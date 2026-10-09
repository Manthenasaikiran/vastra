import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateCartDto } from './dto/create-cart.dto';

@Injectable()
export class CartService {
  constructor(private readonly prisma: PrismaService) {}

  private validateIds(userId: number, productId?: number, variantId?: number) {
    if (!Number.isInteger(userId) || userId <= 0) {
      throw new BadRequestException('Invalid user ID');
    }
    if (productId !== undefined && (!Number.isInteger(productId) || productId <= 0)) {
      throw new BadRequestException('Invalid product ID');
    }
    if (variantId !== undefined && (!Number.isInteger(variantId) || variantId <= 0)) {
      throw new BadRequestException('Invalid variant ID');
    }
  }

  private availableVariantStock(inventory: { quantity: number; reservedQty: number } | null) {
    if (!inventory) return 0;
    return Math.max(0, inventory.quantity - inventory.reservedQty);
  }

  async addToCart(userId: number, dto: CreateCartDto) {
    const productId = Number(dto.productId);
    const variantId = dto.variantId === undefined ? undefined : Number(dto.variantId);
    const quantity = Number(dto.quantity);

    this.validateIds(userId, productId, variantId);

    if (!Number.isInteger(quantity) || quantity < 1) {
      throw new BadRequestException('Quantity must be at least 1');
    }

    const product = await this.prisma.product.findUnique({
      where: { id: productId },
    });

    if (!product || !product.isActive) {
      throw new NotFoundException('Product not found or inactive');
    }

    let variant: any = null;
    let availableStock = Number(product.stock);

    if (variantId !== undefined) {
      variant = await this.prisma.productVariant.findFirst({
        where: {
          id: variantId,
          productId,
          isActive: true,
        },
        include: { inventory: true },
      });

      if (!variant) {
        throw new NotFoundException('Product variant not found or inactive');
      }

      availableStock = this.availableVariantStock(variant.inventory);
    }

    const existingCart = await this.prisma.cart.findFirst({
      where: {
        userId,
        productId,
        ...(variantId === undefined ? { variantId: null } : { variantId }),
      },
    });

    const newQuantity = (existingCart?.quantity ?? 0) + quantity;

    if (newQuantity > availableStock) {
      throw new BadRequestException(
        `Only ${availableStock} item(s) available for the selected ${variantId ? 'variant' : 'product'}`,
      );
    }

    const cart = existingCart
      ? await this.prisma.cart.update({
          where: { id: existingCart.id },
          data: { quantity: newQuantity },
          include: { product: true, variant: { include: { inventory: true } } },
        })
      : await this.prisma.cart.create({
          data: {
            userId,
            productId,
            variantId: variantId ?? null,
            quantity,
          },
          include: { product: true, variant: { include: { inventory: true } } },
        });

    return {
      success: true,
      message: existingCart ? 'Cart updated successfully' : 'Product added to cart',
      cart,
    };
  }

  async getCart(userId: number) {
    this.validateIds(userId);

    return this.prisma.cart.findMany({
      where: { userId },
      include: {
        product: true,
        variant: { include: { inventory: true } },
      },
      orderBy: { id: 'desc' },
    });
  }

  async updateQuantity(userId: number, cartId: number, quantity: number) {
    if (!Number.isInteger(userId) || userId <= 0) {
      throw new BadRequestException('Invalid user ID');
    }
    if (!Number.isInteger(cartId) || cartId <= 0) {
      throw new BadRequestException('Invalid cart ID');
    }
    if (!Number.isInteger(quantity) || quantity < 1) {
      throw new BadRequestException('Quantity must be at least 1');
    }

    const cart = await this.prisma.cart.findFirst({
      where: { id: cartId, userId },
      include: { product: true, variant: { include: { inventory: true } } },
    });

    if (!cart) {
      throw new NotFoundException('Cart item not found');
    }

    const availableStock = cart.variant
      ? this.availableVariantStock(cart.variant.inventory)
      : Number(cart.product.stock);

    if (quantity > availableStock) {
      throw new BadRequestException(
        `Only ${availableStock} item(s) available for the selected ${cart.variant ? 'variant' : 'product'}`,
      );
    }

    const updatedCart = await this.prisma.cart.update({
      where: { id: cartId },
      data: { quantity },
      include: { product: true, variant: { include: { inventory: true } } },
    });

    return {
      success: true,
      message: 'Cart quantity updated successfully',
      cart: updatedCart,
    };
  }

  async deleteCart(userId: number, cartId: number) {
    if (!Number.isInteger(userId) || userId <= 0) {
      throw new BadRequestException('Invalid user ID');
    }
    if (!Number.isInteger(cartId) || cartId <= 0) {
      throw new BadRequestException('Invalid cart ID');
    }

    const cart = await this.prisma.cart.findFirst({
      where: { id: cartId, userId },
    });

    if (!cart) {
      throw new NotFoundException('Cart item not found');
    }

    const deleted = await this.prisma.cart.delete({ where: { id: cartId } });

    return {
      success: true,
      message: 'Cart item removed successfully',
      cart: deleted,
    };
  }
}
