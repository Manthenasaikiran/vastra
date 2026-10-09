import {
  Injectable,
  BadRequestException,
  NotFoundException,
} from '@nestjs/common';

import { PrismaService } from '../prisma/prisma.service';
import { OrderService } from '../order/order.service';

import Razorpay from 'razorpay';

import * as crypto from 'crypto';

@Injectable()
export class PaymentService {
  private razorpay: Razorpay;

  constructor(
    private readonly prisma: PrismaService,
    private readonly orderService: OrderService,
  ) {
    // Initialize Razorpay
    this.razorpay = new Razorpay({
      key_id: process.env.RAZORPAY_KEY_ID!,
      key_secret: process.env.RAZORPAY_KEY_SECRET!,
    });
  }

  // ============================================================
  // CREATE RAZORPAY PAYMENT ORDER
  // ============================================================

  async createOrder(amount: number, orderId: number, actor?: { id: number; role: string }) {

    const numericAmount = Number(amount);
    const numericOrderId = Number(orderId);

    // Validate amount
    // The browser amount is intentionally not authoritative. It is accepted
    // only for backward compatibility with the existing frontend contract.

    // Validate orderId
    if (!numericOrderId) {
      throw new BadRequestException(
        'Invalid order ID.',
      );
    }

    // ------------------------------------------------------------
    // Find order
    // ------------------------------------------------------------

    const order = await this.prisma.order.findUnique({
      where: {
        id: numericOrderId,
      },
    });

    if (!order) {
      throw new NotFoundException(
        'Order not found. Please place an order first.',
      );
    }

    if (actor?.role === 'CUSTOMER' && order.userId !== actor.id) {
      throw new NotFoundException('Order not found.');
    }

    // Never trust the amount supplied by the browser. The order total is authoritative.
    const authoritativeAmount = Number(order.totalAmount);
    if (!Number.isFinite(authoritativeAmount) || authoritativeAmount <= 0) {
      throw new BadRequestException('Order has an invalid payable amount.');
    }

    // ------------------------------------------------------------
    // Check existing payment
    // ------------------------------------------------------------

    const existingPayment =
      await this.prisma.payment.findFirst({
        where: {
          orderId: numericOrderId,
        },
      });

    if (existingPayment) {
      if (existingPayment.status === 'SUCCESS') {
        return {
          success: true,
          message: 'Payment already completed for this order.',
          payment: existingPayment,
          alreadyPaid: true,
        };
      }

      return {
        success: true,
        message: 'Existing payment order ready.',
        payment: existingPayment,
        razorpayOrder: {
          id: existingPayment.razorpayOrderId,
          amount: Math.round(authoritativeAmount * 100),
          currency: 'INR',
        },
      };
    }

    // ------------------------------------------------------------
    // Convert INR to paise
    // Example:
    // ₹2000 = 200000 paise
    // ------------------------------------------------------------

    const amountInPaise = Math.round(authoritativeAmount * 100);

    // ------------------------------------------------------------
    // Create Razorpay order
    // ------------------------------------------------------------

    let razorpayOrder;

    try {
      razorpayOrder =
        await this.razorpay.orders.create({
          amount: amountInPaise,
          currency: 'INR',
          receipt: `ORDER_${numericOrderId}_${Date.now()}`,
        });
    } catch (error) {
      // Do not log payment credentials, payloads, or gateway responses.
      throw new BadRequestException(
        'Unable to create Razorpay order. Please check Razorpay API credentials.',
      );
    }

    // ------------------------------------------------------------
    // Save payment in database
    // IMPORTANT:
    // razorpayPaymentId is NULL because payment has
    // not been completed yet.
    // ------------------------------------------------------------

    let payment;
    try {
      payment = await this.prisma.payment.create({
        data: {
          orderId: numericOrderId,
          amount: authoritativeAmount,
          amountPaise: amountInPaise,
          razorpayOrderId: razorpayOrder.id,
          razorpayPaymentId: null,
          status: 'PENDING',
        },
      });
    } catch (error: any) {
      // orderId is unique. If two requests race, return the already-created
      // payment rather than exposing a duplicate-payment error.
      if (error?.code === 'P2002') {
        const racedPayment = await this.prisma.payment.findUnique({
          where: { orderId: numericOrderId },
        });
        if (racedPayment) {
          return {
            success: true,
            message: 'Payment already exists for this order.',
            payment: racedPayment,
          };
        }
      }
      throw error;
    }

    return {
      success: true,

      message:
        'Payment order created successfully.',

      payment,

      razorpayOrder,
    };
  }

  // ============================================================
  // VERIFY RAZORPAY PAYMENT
  // ============================================================

  async verifyPayment(body: any, actor?: { id: number; role: string }) {

    const {
      razorpay_order_id,
      razorpay_payment_id,
      razorpay_signature,
    } = body;

    // ------------------------------------------------------------
    // Validate Razorpay response
    // ------------------------------------------------------------

    if (
      !razorpay_order_id ||
      !razorpay_payment_id ||
      !razorpay_signature
    ) {
      throw new BadRequestException(
        'Invalid Razorpay payment response.',
      );
    }

    // ------------------------------------------------------------
    // Generate signature
    // ------------------------------------------------------------

    const keySecret =
      process.env.RAZORPAY_KEY_SECRET;

    if (!keySecret) {
      throw new BadRequestException(
        'Razorpay key secret is not configured.',
      );
    }

    const generatedSignature =
      crypto
        .createHmac(
          'sha256',
          keySecret,
        )
        .update(
          `${razorpay_order_id}|${razorpay_payment_id}`,
        )
        .digest('hex');

    // ------------------------------------------------------------
    // Compare signatures
    // ------------------------------------------------------------

    const expected = Buffer.from(generatedSignature, 'utf8');
    const received = Buffer.from(String(razorpay_signature), 'utf8');
    if (
      expected.length !== received.length ||
      !crypto.timingSafeEqual(expected, received)
    ) {
      throw new BadRequestException(
        'Payment verification failed.',
      );
    }

    // ------------------------------------------------------------
    // Find payment
    // ------------------------------------------------------------

    const existingPayment =
      await this.prisma.payment.findUnique({
        where: {
          razorpayOrderId:
            razorpay_order_id,
        },
      });

    if (!existingPayment) {
      throw new NotFoundException(
        'Payment record not found.',
      );
    }

    if (actor?.role === 'CUSTOMER') {
      const order = await this.prisma.order.findUnique({ where: { id: existingPayment.orderId }, select: { userId: true } });
      if (!order || order.userId !== actor.id) throw new NotFoundException('Payment not found.');
    }

    // Verification is idempotent: webhook/retry/browser retries must not
    // create a second state transition or duplicate business side effects.
    if (existingPayment.status === 'SUCCESS') {
      return {
        success: true,
        message: 'Payment already verified.',
        payment: existingPayment,
      };
    }

    // ------------------------------------------------------------
    // Update payment
    // ------------------------------------------------------------

    const payment =
      await this.prisma.payment.update({
        where: {
          razorpayOrderId:
            razorpay_order_id,
        },

        data: {
          razorpayPaymentId:
            razorpay_payment_id,

          status: 'SUCCESS',
        },
      });

    // ------------------------------------------------------------
    // Update order status
    // ------------------------------------------------------------

    const order = await this.prisma.order.findUnique({
      where: { id: payment.orderId },
      select: { id: true, status: true },
    });

    if (!order) {
      throw new NotFoundException('Order not found.');
    }

    const orderStatus = String(order.status || 'PENDING').toUpperCase();
    if (!['PENDING', 'PAID'].includes(orderStatus)) {
      throw new BadRequestException(
        `Payment cannot be applied to an order in ${orderStatus} state.`,
      );
    }

    if (orderStatus === 'PENDING') {
      await this.prisma.order.update({
        where: { id: payment.orderId },
        data: { status: 'PAID' },
      });
    }

    // Convert the temporary inventory reservation into a completed sale.
    // This is idempotent at the payment layer because SUCCESS is returned
    // above on retries. If finalization fails, surface the error instead of
    // silently reporting a successful checkout.
    await this.orderService.finalizeReservedInventory(payment.orderId);

    return {
      success: true,

      message:
        'Payment verified successfully.',

      payment,
    };
  }

  // ============================================================
  // CASH ON DELIVERY
  // ============================================================

  async createCODOrder(orderId: number, actor?: { id: number; role: string }) {

    const numericOrderId = Number(orderId);

    // ------------------------------------------------------------
    // Validate order ID
    // ------------------------------------------------------------

    if (!numericOrderId) {
      throw new BadRequestException(
        'Invalid order ID.',
      );
    }

    // ------------------------------------------------------------
    // Find order
    // ------------------------------------------------------------

    const order = await this.prisma.order.findUnique({
      where: {
        id: numericOrderId,
      },
    });

    if (!order) {
      throw new NotFoundException(
        'Order not found. Please place an order first.',
      );
    }

    if (actor?.role === 'CUSTOMER' && order.userId !== actor.id) {
      throw new NotFoundException('Order not found.');
    }

    // ------------------------------------------------------------
    // Check existing payment
    // ------------------------------------------------------------

    const existingPayment =
      await this.prisma.payment.findFirst({
        where: {
          orderId: numericOrderId,
        },
      });

    if (existingPayment) {

      return {
        success: true,

        message:
          'Payment already exists for this order.',

        payment: existingPayment,
      };
    }

    // ------------------------------------------------------------
    // Create unique COD reference
    //
    // DO NOT use empty string here because
    // razorpayOrderId is UNIQUE in your database.
    // ------------------------------------------------------------

    const codReference =
      `COD_${numericOrderId}_${Date.now()}`;

    // ------------------------------------------------------------
    // Save COD payment
    // ------------------------------------------------------------

    const payment =
      await this.prisma.payment.create({
        data: {
          orderId: numericOrderId,

          amount: Number(
            order.totalAmount,
          ),
          amountPaise: Math.round(Number(order.totalAmount) * 100),

          razorpayOrderId:
            codReference,

          razorpayPaymentId: null,

          status: 'SUCCESS',
        },
      });

    // COD is accepted immediately, so finalize the reservation now.
    await this.orderService.finalizeReservedInventory(numericOrderId);

    if (String(order.status).toUpperCase() === 'PENDING') {
      await this.prisma.order.update({
        where: { id: numericOrderId },
        data: { status: 'CONFIRMED' },
      });
    }

    return {
      success: true,

      message:
        'Cash on Delivery order placed successfully.',

      payment,

      paymentMethod: 'COD',
    };
  }

  // ============================================================
  // GET ALL PAYMENTS
  // ============================================================

  async getPayments() {
    return this.prisma.payment.findMany({
      include: {
        order: true,
      },

      orderBy: {
        id: 'desc',
      },
    });
  }
}