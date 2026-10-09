import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';

import { PrismaService } from '../prisma/prisma.service';
import { CreateOrderDto } from './dto/create-order.dto';
import { CheckoutDto, CheckoutAddressDto } from './dto/checkout.dto';
import { NotificationService } from '../notification/notification.service';
import { Prisma } from '@prisma/client';

@Injectable()
export class OrderService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly notifications: NotificationService,
  ) {}

  // =====================================================
  // ALLOWED ORDER STATUSES
  // =====================================================

  private readonly allowedStatuses = [
    'PENDING',
    'PAID',
    'CONFIRMED',
    'PROCESSING',
    'SHIPPED',
    'DELIVERED',
    'CANCELLED',
  ];

  // Server-side order lifecycle. Admin clients cannot jump an order
  // directly to an arbitrary state; payment and delivery services can
  // still perform their own specialized transitions.
  private readonly statusTransitions: Record<string, string[]> = {
    PENDING: ['PAID', 'CONFIRMED', 'CANCELLED'],
    PAID: ['CONFIRMED', 'PROCESSING', 'CANCELLED'],
    CONFIRMED: ['PROCESSING', 'CANCELLED'],
    PROCESSING: ['SHIPPED', 'CANCELLED'],
    SHIPPED: ['DELIVERED'],
    DELIVERED: [],
    CANCELLED: [],
  };

  // =====================================================
  // COMMON ORDER INCLUDE
  // =====================================================

  private readonly orderInclude = {
    user: { select: { id: true, name: true, email: true, mobile: true } },
    orderItems: { include: { product: { select: { id: true, name: true, brand: true, imageUrl: true } } } },
    payment: { select: { id: true, amount: true, razorpayOrderId: true, razorpayPaymentId: true, status: true, createdAt: true } },
    shippingAddress: true,
    billingAddress: true,
    deliveryAssignment: {
      include: {
        deliveryPartner: {
          include: { user: { select: { id: true, name: true, mobile: true } } },
        },
      },
    },
  };

  // =====================================================
  // CREATE ORDER
  // POST /orders
  // =====================================================

  async create(
    createOrderDto: CreateOrderDto,
  ) {
    const {
      userId,
      items,
    } = createOrderDto;

    // ---------------------------------------------------
    // Validate user
    // ---------------------------------------------------

    const user =
      await this.prisma.user.findUnique({
        where: {
          id: userId,
        },
      });

    if (!user) {
      throw new NotFoundException(
        'User not found',
      );
    }

    // ---------------------------------------------------
    // Validate items
    // ---------------------------------------------------

    if (
      !items ||
      !Array.isArray(items) ||
      items.length === 0
    ) {
      throw new BadRequestException(
        'Order must contain at least one product.',
      );
    }

    // ---------------------------------------------------
    // Validate quantities
    // ---------------------------------------------------

    for (const item of items) {
      if (
        !item.quantity ||
        item.quantity <= 0
      ) {
        throw new BadRequestException(
          'Product quantity must be greater than 0.',
        );
      }

      if (
        !item.productId ||
        item.productId <= 0
      ) {
        throw new BadRequestException(
          'Invalid product ID.',
        );
      }
    }

    // ---------------------------------------------------
    // Prevent duplicate product IDs
    // ---------------------------------------------------

    const productIds =
      items.map(
        (item) => item.productId,
      );

    const uniqueProductIds =
      [...new Set(productIds)];

    if (
      uniqueProductIds.length !==
      productIds.length
    ) {
      throw new BadRequestException(
        'Duplicate products are not allowed in the same order.',
      );
    }

    // ---------------------------------------------------
    // Get products
    // ---------------------------------------------------

    const products =
      await this.prisma.product.findMany({
        where: {
          id: {
            in: uniqueProductIds,
          },
        },
      });

    // ---------------------------------------------------
    // Make sure all products exist
    // ---------------------------------------------------

    if (
      products.length !==
      uniqueProductIds.length
    ) {
      const foundIds =
        products.map(
          (product) => product.id,
        );

      const missingIds =
        uniqueProductIds.filter(
          (id) =>
            !foundIds.includes(id),
        );

      throw new NotFoundException(
        `Product(s) not found: ${missingIds.join(
          ', ',
        )}`,
      );
    }

    // ---------------------------------------------------
    // Prepare order items
    // ---------------------------------------------------

    let totalAmount = 0;

    const orderItems: Prisma.OrderItemCreateWithoutOrderInput[] =
      items.map((item) => {
        const product =
          products.find(
            (p) =>
              p.id ===
              item.productId,
          );

        if (!product) {
          throw new NotFoundException(
            `Product ${item.productId} not found`,
          );
        }

        // ---------------------------------------------
        // Stock check
        // ---------------------------------------------

        if (
          item.quantity >
          product.stock
        ) {
          throw new BadRequestException(
            `${product.name} has only ${product.stock} items available.`,
          );
        }

        // ---------------------------------------------
        // Calculate using database price
        // ---------------------------------------------

        const itemTotal =
          Number(product.price) *
          item.quantity;

        totalAmount +=
          itemTotal;

        return {
          product: {
            connect: { id: product.id },
          },
          quantity: item.quantity,
          price: Number(product.price),
          pricePaise: Math.round(Number(product.price) * 100),
        };
      });

    // =================================================
    // DATABASE TRANSACTION
    // =================================================

    const order =
      await this.prisma.$transaction(
        async (tx) => {
          // -------------------------------------------
          // Create order
          // -------------------------------------------

          const newOrder =
            await tx.order.create({
              data: {
                userId,

                totalAmount,
                totalAmountPaise: Math.round(totalAmount * 100),

                status:
                  'PENDING',

                orderNumber: `VST-${Date.now()}-${Math.floor(1000 + Math.random() * 9000)}`,

                orderItems: {
                  create:
                    orderItems,
                },
              },

              include:
                this.orderInclude,
            });

          // -------------------------------------------
          // Reduce product stock
          // -------------------------------------------

          for (const item of items) {
            const product =
              products.find(
                (p) =>
                  p.id ===
                  item.productId,
              );

            if (!product) {
              throw new NotFoundException(
                `Product ${item.productId} not found`,
              );
            }

            // Atomic stock reservation: the database only decrements when
            // enough stock still exists. This closes the overselling race
            // between two simultaneous checkouts.
            const updated = await tx.product.updateMany({
              where: {
                id: product.id,
                stock: { gte: item.quantity },
              },
              data: {
                stock: { decrement: item.quantity },
              },
            });

            if (updated.count !== 1) {
              throw new BadRequestException(
                `${product.name} is no longer available in the requested quantity. Please refresh your cart.`,
              );
            }
          }

          return newOrder;
        },
      );

    // =================================================
    // RESPONSE
    // =================================================

    await this.notifications.create(userId, 'ORDER_CREATED', 'Order placed', `Your order ${order.orderNumber ?? `#${order.id}`} has been placed successfully.`, { orderId: order.id });
    return { success: true, message: 'Order created successfully.', order };
  }

  // =====================================================
  // PRODUCTION CHECKOUT
  // POST /orders/checkout
  //
  // The browser sends only cart selection + address data.
  // Prices, variants and stock are read from the database.
  // Inventory reservation and order creation happen in ONE transaction.
  // =====================================================

  async checkout(userId: number, dto: CheckoutDto) {
    if (!Number.isInteger(userId) || userId <= 0) {
      throw new BadRequestException('Invalid user ID.');
    }

    const user = await this.prisma.user.findUnique({ where: { id: userId } });
    if (!user) throw new NotFoundException('User not found.');

    const cartItems = await this.prisma.cart.findMany({
      where: {
        userId,
        ...(dto.cartItemIds?.length ? { id: { in: dto.cartItemIds } } : {}),
      },
      include: {
        product: true,
        variant: { include: { inventory: true } },
      },
      orderBy: { id: 'asc' },
    });

    if (!cartItems.length) {
      throw new BadRequestException('Your cart is empty.');
    }

    if (dto.cartItemIds?.length && cartItems.length !== new Set(dto.cartItemIds).size) {
      throw new BadRequestException('One or more selected cart items were not found.');
    }

    this.validateCheckoutAddress(dto.shippingAddress);
    if (dto.billingAddress) this.validateCheckoutAddress(dto.billingAddress);

    const shippingAddress = dto.shippingAddress;
    const billingAddress = dto.billingAddress ?? dto.shippingAddress;

    const result = await this.prisma.$transaction(async (tx) => {
      let subtotalPaise = 0;
      const orderItems: Prisma.OrderItemCreateWithoutOrderInput[] = [];

      for (const cartItem of cartItems) {
        if (!cartItem.product.isActive) {
          throw new BadRequestException(`${cartItem.product.name} is no longer available.`);
        }

        const quantity = Number(cartItem.quantity);
        if (!Number.isInteger(quantity) || quantity < 1) {
          throw new BadRequestException(`Invalid quantity for ${cartItem.product.name}.`);
        }

        let unitPricePaise: number;

        if (cartItem.variantId !== null) {
          const variant = cartItem.variant;
          if (!variant || !variant.isActive || variant.productId !== cartItem.productId) {
            throw new BadRequestException(`${cartItem.product.name} has an invalid product variant.`);
          }

          unitPricePaise = Number(variant.pricePaise);
          if (!Number.isInteger(unitPricePaise) || unitPricePaise < 0) {
            throw new BadRequestException(`Invalid price for ${cartItem.product.name}.`);
          }

          // Atomic reservation: only increment reservedQty when enough
          // unreserved inventory remains at the exact moment of checkout.
          const reserved = await tx.$executeRaw`
            UPDATE "inventory"
            SET "reservedQty" = "reservedQty" + ${quantity}
            WHERE "id" = ${variant.inventory?.id ?? 0}
              AND "quantity" - "reservedQty" >= ${quantity}
          `;

          if (reserved !== 1) {
            throw new BadRequestException(
              `${cartItem.product.name}${variant.size ? ` (${variant.size}` : ''}${variant.color ? `${variant.size ? ', ' : ' ('}${variant.color}` : ''}${variant.size || variant.color ? ')' : ''} is no longer available in the requested quantity.`,
            );
          }
        } else {
          unitPricePaise = Math.round(Number(cartItem.product.price) * 100);
          if (!Number.isInteger(unitPricePaise) || unitPricePaise < 0) {
            throw new BadRequestException(`Invalid price for ${cartItem.product.name}.`);
          }

          // Legacy products without variants use the product stock column.
          const reserved = await tx.product.updateMany({
            where: {
              id: cartItem.productId,
              isActive: true,
              stock: { gte: quantity },
            },
            data: { stock: { decrement: quantity } },
          });

          if (reserved.count !== 1) {
            throw new BadRequestException(
              `${cartItem.product.name} is no longer available in the requested quantity. Please refresh your cart.`,
            );
          }
        }

        subtotalPaise += unitPricePaise * quantity;
        orderItems.push({
          product: {
            connect: { id: cartItem.productId },
          },
          ...(cartItem.variantId !== null
            ? { variant: { connect: { id: cartItem.variantId } } }
            : {}),
          quantity,
          // Store both INR and integer paise for compatibility and exact money accounting.
          price: unitPricePaise / 100,
          pricePaise: unitPricePaise,
        });
      }

      if (subtotalPaise <= 0) {
        throw new BadRequestException('Order total must be greater than zero.');
      }

      const createdShippingAddress = await tx.address.create({
        data: {
          userId,
          fullName: shippingAddress.fullName.trim(),
          phone: shippingAddress.phone.trim(),
          addressLine1: shippingAddress.addressLine1.trim(),
          addressLine2: shippingAddress.addressLine2?.trim() || null,
          city: shippingAddress.city.trim(),
          state: shippingAddress.state.trim(),
          postalCode: shippingAddress.postalCode.trim(),
          country: shippingAddress.country?.trim() || 'India',
          landmark: shippingAddress.landmark?.trim() || null,
        },
      });

      const createdBillingAddress =
        JSON.stringify(billingAddress) === JSON.stringify(shippingAddress)
          ? createdShippingAddress
          : await tx.address.create({
              data: {
                userId,
                fullName: billingAddress.fullName.trim(),
                phone: billingAddress.phone.trim(),
                addressLine1: billingAddress.addressLine1.trim(),
                addressLine2: billingAddress.addressLine2?.trim() || null,
                city: billingAddress.city.trim(),
                state: billingAddress.state.trim(),
                postalCode: billingAddress.postalCode.trim(),
                country: billingAddress.country?.trim() || 'India',
                landmark: billingAddress.landmark?.trim() || null,
              },
            });

      const orderNumber = `VST-${Date.now()}-${Math.floor(100000 + Math.random() * 900000)}`;

      const order = await tx.order.create({
        data: {
          userId,
          totalAmount: subtotalPaise / 100,
          totalAmountPaise: subtotalPaise,
          subtotalPaise,
          discountPaise: 0,
          shippingPaise: 0,
          taxPaise: 0,
          status: 'PENDING',
          orderNumber,
          shippingAddressId: createdShippingAddress.id,
          billingAddressId: createdBillingAddress.id,
          orderItems: { create: orderItems },
        },
        include: this.orderInclude,
      });

      await tx.cart.deleteMany({
        where: { id: { in: cartItems.map((item) => item.id) }, userId },
      });

      for (const cartItem of cartItems) {
        if (cartItem.variantId && cartItem.variant?.inventory?.id) {
          await tx.inventoryTransaction.create({
            data: {
              inventoryId: cartItem.variant.inventory.id,
              changeQty: cartItem.quantity,
              reason: 'RESERVED_FOR_ORDER',
              referenceType: 'ORDER',
              referenceId: String(order.id),
              createdById: userId,
            },
          });
        }
      }

      return order;
    });

    await this.notifications.create(
      userId,
      'ORDER_CREATED',
      'Order placed',
      `Your order ${result.orderNumber ?? `#${result.id}`} has been placed successfully.`,
      { orderId: result.id },
    );

    return {
      success: true,
      message: 'Checkout completed and inventory reserved successfully.',
      order: result,
    };
  }

  private validateCheckoutAddress(address: CheckoutAddressDto) {
    const fields: Array<[string, unknown]> = [
      ['full name', address?.fullName],
      ['phone', address?.phone],
      ['address', address?.addressLine1],
      ['city', address?.city],
      ['state', address?.state],
      ['postal code', address?.postalCode],
    ];

    for (const [label, value] of fields) {
      if (typeof value !== 'string' || !value.trim()) {
        throw new BadRequestException(`${label} is required.`);
      }
    }
  }

  // =====================================================
  // FINALIZE RESERVED INVENTORY
  // Called after a payment becomes successful / COD is accepted.
  // =====================================================

  async finalizeReservedInventory(orderId: number) {
    const order = await this.prisma.order.findUnique({
      where: { id: orderId },
      include: { orderItems: { include: { variant: { include: { inventory: true } } } } },
    });

    if (!order) throw new NotFoundException('Order not found.');

    await this.prisma.$transaction(async (tx) => {
      for (const item of order.orderItems) {
        if (!item.variantId || !item.variant?.inventory) continue;

        const inventoryId = item.variant.inventory.id;
        const updated = await tx.$executeRaw`
          UPDATE "inventory"
          SET "quantity" = "quantity" - ${item.quantity},
              "reservedQty" = "reservedQty" - ${item.quantity}
          WHERE "id" = ${inventoryId}
            AND "reservedQty" >= ${item.quantity}
            AND "quantity" >= ${item.quantity}
        `;

        if (updated !== 1) {
          throw new BadRequestException('Reserved inventory could not be finalized.');
        }

        await tx.inventoryTransaction.create({
          data: {
            inventoryId,
            changeQty: -item.quantity,
            reason: 'SOLD',
            referenceType: 'ORDER',
            referenceId: String(order.id),
          },
        });
      }
    });
  }

  // =====================================================
  // RELEASE RESERVED INVENTORY
  // Used when a pending order is cancelled before fulfillment.
  // =====================================================

  async releaseReservedInventory(orderId: number, actorId?: number) {
    const order = await this.prisma.order.findUnique({
      where: { id: orderId },
      include: { orderItems: { include: { variant: { include: { inventory: true } } } } },
    });

    if (!order) throw new NotFoundException('Order not found.');

    await this.prisma.$transaction(async (tx) => {
      for (const item of order.orderItems) {
        if (item.variantId && item.variant?.inventory) {
          const inventoryId = item.variant.inventory.id;
          const updated = await tx.$executeRaw`
            UPDATE "inventory"
            SET "reservedQty" = "reservedQty" - ${item.quantity}
            WHERE "id" = ${inventoryId}
              AND "reservedQty" >= ${item.quantity}
          `;

          if (updated !== 1) {
            throw new BadRequestException('Reserved inventory could not be released.');
          }

          await tx.inventoryTransaction.create({
            data: {
              inventoryId,
              changeQty: -item.quantity,
              reason: 'RESERVATION_RELEASED',
              referenceType: 'ORDER',
              referenceId: String(order.id),
              createdById: actorId ?? null,
            },
          });
        } else {
          await tx.product.update({
            where: { id: item.productId },
            data: { stock: { increment: item.quantity } },
          });
        }
      }
    });
  }

  // =====================================================
  // GET ALL ORDERS
  // GET /orders
  // =====================================================

  async findByUser(userId: number) {
    if (!Number.isInteger(userId) || userId <= 0) throw new BadRequestException('Invalid user ID.');
    return this.prisma.order.findMany({
      where: { userId },
      include: this.orderInclude,
      orderBy: { createdAt: 'desc' },
    });
  }

  async findAll() {
    return this.prisma.order.findMany({
      include:
        this.orderInclude,

      orderBy: {
        createdAt: 'desc',
      },
    });
  }

  // =====================================================
  // GET ONE ORDER
  // GET /orders/:id
  // =====================================================

  async findOne(id: number, actor?: { id: number; role: string }) {
    if (
      !Number.isInteger(id) ||
      id <= 0
    ) {
      throw new BadRequestException(
        'Invalid order ID.',
      );
    }

    const order =
      await this.prisma.order.findUnique({
        where: {
          id,
        },

        include:
          this.orderInclude,
      });

    if (!order) {
      throw new NotFoundException(
        'Order not found',
      );
    }

    if (actor?.role === 'CUSTOMER' && order.userId !== actor.id) {
      throw new NotFoundException('Order not found');
    }

    return order;
  }

  async getTracking(id: number, actor: { id: number; role: string }) {
    if (!Number.isInteger(id) || id <= 0) {
      throw new BadRequestException('Invalid order ID.');
    }

    const order = await this.prisma.order.findUnique({
      where: { id },
      include: {
        deliveryAssignment: {
          include: {
            deliveryPartner: {
              select: {
                id: true,
                partnerCode: true,
                currentLatitude: true,
                currentLongitude: true,
                lastLocationAt: true,
                user: { select: { name: true, mobile: true } },
              },
            },
            trackingEvents: { orderBy: { createdAt: 'asc' } },
          },
        },
      },
    });

    if (!order || (actor.role === 'CUSTOMER' && order.userId !== actor.id)) {
      throw new NotFoundException('Order not found');
    }

    return {
      orderId: id,
      orderNumber: order.orderNumber,
      status: order.status,
      assignment: order.deliveryAssignment,
    };
  }

  // =====================================================
  // UPDATE STATUS
  // PATCH /orders/:id/:status
  // =====================================================

  async updateStatus(
    id: number,
    status: string,
  ) {
    if (
      !Number.isInteger(id) ||
      id <= 0
    ) {
      throw new BadRequestException(
        'Invalid order ID.',
      );
    }

    // ---------------------------------------------------
    // Normalize status
    // ---------------------------------------------------

    const normalizedStatus =
      String(status || '')
        .trim()
        .toUpperCase();

    // ---------------------------------------------------
    // Validate status
    // ---------------------------------------------------

    if (
      !this.allowedStatuses.includes(
        normalizedStatus,
      )
    ) {
      throw new BadRequestException(
        `Invalid order status. Allowed statuses: ${this.allowedStatuses.join(
          ', ',
        )}`,
      );
    }

    // ---------------------------------------------------
    // Check order
    // ---------------------------------------------------

    const order =
      await this.prisma.order.findUnique({
        where: {
          id,
        },
      });

    if (!order) {
      throw new NotFoundException(
        'Order not found',
      );
    }

    const currentStatus =
      String(
        order.status ||
          'PENDING',
      )
        .trim()
        .toUpperCase();

    // ---------------------------------------------------
    // Already same status
    // ---------------------------------------------------

    if (
      currentStatus ===
      normalizedStatus
    ) {
      return {
        success: true,

        message:
          `Order is already ${normalizedStatus}.`,

        order:
          await this.prisma.order.findUnique({
            where: {
              id,
            },

            include:
              this.orderInclude,
          }),
      };
    }

    const nextStatuses = this.statusTransitions[currentStatus] ?? [];
    if (!nextStatuses.includes(normalizedStatus)) {
      throw new BadRequestException(
        `Invalid order transition: ${currentStatus} -> ${normalizedStatus}.`,
      );
    }


    const updatedOrder =
      await this.prisma.order.update({
        where: {
          id,
        },

        data: {
          status:
            normalizedStatus,
        },

        include:
          this.orderInclude,
      });

    await this.notifications.create(order.userId, 'ORDER_STATUS', 'Order status updated', `Your order #${order.orderNumber ?? order.id} is now ${normalizedStatus}.`, { orderId: order.id, status: normalizedStatus });

    return {
      success: true,
      message: `Order status updated to ${normalizedStatus}.`,
      order: updatedOrder,
    };
  }

  // =====================================================
  // CANCEL ORDER
  // PATCH /orders/:id/cancel
  // =====================================================

  async cancelOrder(id: number, actor?: { id: number; role: string }) {
    if (
      !Number.isInteger(id) ||
      id <= 0
    ) {
      throw new BadRequestException(
        'Invalid order ID.',
      );
    }

    // =================================================
    // TRANSACTION
    // =================================================

    const result =
      await this.prisma.$transaction(
        async (tx) => {
          // -------------------------------------------
          // Get order with items
          // -------------------------------------------

          const order =
            await tx.order.findUnique({
              where: {
                id,
              },

              include: {
                orderItems: true,
              },
            });

          // -------------------------------------------
          // Order not found
          // -------------------------------------------

          if (!order) {
            throw new NotFoundException(
              'Order not found',
            );
          }

          if (actor?.role === 'CUSTOMER' && order.userId !== actor.id) {
            throw new NotFoundException('Order not found');
          }

          // -------------------------------------------
          // Current status
          // -------------------------------------------

          const currentStatus =
            String(
              order.status ||
                'PENDING',
            )
              .trim()
              .toUpperCase();

          // -------------------------------------------
          // Already cancelled
          // -------------------------------------------

          if (
            currentStatus ===
            'CANCELLED'
          ) {
            return {
              alreadyCancelled:
                true,

              orderId:
                order.id,
            };
          }

          // -------------------------------------------
          // Cannot cancel shipped
          // -------------------------------------------

          if (
            currentStatus ===
            'SHIPPED'
          ) {
            throw new BadRequestException(
              'Shipped orders cannot be cancelled.',
            );
          }

          // -------------------------------------------
          // Cannot cancel delivered
          // -------------------------------------------

          if (
            currentStatus ===
            'DELIVERED'
          ) {
            throw new BadRequestException(
              'Delivered orders cannot be cancelled.',
            );
          }

          // -------------------------------------------
          // Only these statuses can be cancelled
          // -------------------------------------------

          const cancellableStatuses = [
            'PENDING',
            'CONFIRMED',
            'PROCESSING',
          ];

          if (
            !cancellableStatuses.includes(
              currentStatus,
            )
          ) {
            throw new BadRequestException(
              `Order cannot be cancelled from status ${currentStatus}.`,
            );
          }

          // -------------------------------------------
          // Update order to CANCELLED
          // -------------------------------------------

          const updatedOrder =
            await tx.order.update({
              where: {
                id,
              },

              data: {
                status:
                  'CANCELLED',
              },
            });

          // -------------------------------------------
          // Release inventory reservation / restore legacy stock
          // -------------------------------------------

          for (const item of order.orderItems) {
            if (item.variantId) {
              const inventory = await tx.inventory.findUnique({
                where: { variantId: item.variantId },
              });

              if (inventory) {
                const released = await tx.$executeRaw`
                  UPDATE "inventory"
                  SET "reservedQty" = "reservedQty" - ${item.quantity}
                  WHERE "id" = ${inventory.id}
                    AND "reservedQty" >= ${item.quantity}
                `;

                if (released !== 1) {
                  throw new BadRequestException('Reserved inventory could not be released during cancellation.');
                }

                await tx.inventoryTransaction.create({
                  data: {
                    inventoryId: inventory.id,
                    changeQty: -item.quantity,
                    reason: 'RESERVATION_RELEASED',
                    referenceType: 'ORDER',
                    referenceId: String(order.id),
                    createdById: actor?.id ?? null,
                  },
                });
              }
            } else {
              await tx.product.update({
                where: { id: item.productId },
                data: { stock: { increment: item.quantity } },
              });
            }
          }

          return {
            alreadyCancelled:
              false,

            orderId:
              updatedOrder.id,
          };
        },
      );

    // =================================================
    // ALREADY CANCELLED RESPONSE
    // =================================================

    if (
      result.alreadyCancelled
    ) {
      const existingOrder =
        await this.prisma.order.findUnique({
          where: {
            id:
              result.orderId,
          },

          include:
            this.orderInclude,
        });

      return {
        success: true,

        message:
          'Order is already cancelled.',

        order:
          existingOrder,
      };
    }

    // =================================================
    // GET UPDATED ORDER
    // =================================================

    const cancelledOrder =
      await this.prisma.order.findUnique({
        where: {
          id:
            result.orderId,
        },

        include:
          this.orderInclude,
      });

    if (cancelledOrder) {
      await this.notifications.create(cancelledOrder.userId, 'ORDER_CANCELLED', 'Order cancelled', `Your order #${cancelledOrder.orderNumber ?? cancelledOrder.id} has been cancelled.`, { orderId: cancelledOrder.id });
    }

    // =================================================
    // RESPONSE
    // =================================================

    return {
      success: true,
      message: 'Order cancelled successfully.',
      order: cancelledOrder,
    };
  }

  // =====================================================
  // DELETE ORDER
  // DELETE /orders/:id
  // =====================================================

  async delete(id: number) {
    if (
      !Number.isInteger(id) ||
      id <= 0
    ) {
      throw new BadRequestException(
        'Invalid order ID.',
      );
    }

    // ---------------------------------------------------
    // Find order
    // ---------------------------------------------------

    const order =
      await this.prisma.order.findUnique({
        where: {
          id,
        },

        include: {
          orderItems: true,
        },
      });

    if (!order) {
      throw new NotFoundException(
        'Order not found',
      );
    }

    // ---------------------------------------------------
    // Current status
    // ---------------------------------------------------

    const currentStatus =
      String(
        order.status ||
          'PENDING',
      )
        .trim()
        .toUpperCase();

    // ---------------------------------------------------
    // Protect shipped orders
    // ---------------------------------------------------

    if (
      currentStatus ===
      'SHIPPED'
    ) {
      throw new BadRequestException(
        'Shipped orders cannot be permanently deleted.',
      );
    }

    // ---------------------------------------------------
    // Protect delivered orders
    // ---------------------------------------------------

    if (
      currentStatus ===
      'DELIVERED'
    ) {
      throw new BadRequestException(
        'Delivered orders cannot be permanently deleted.',
      );
    }

    // ---------------------------------------------------
    // Delete order
    // ---------------------------------------------------

    const deletedOrder =
      await this.prisma.order.delete({
        where: {
          id,
        },
      });

    // ---------------------------------------------------
    // Response
    // ---------------------------------------------------

    return {
      success: true,

      message:
        'Order deleted successfully.',

      order:
        deletedOrder,
    };
  }
}