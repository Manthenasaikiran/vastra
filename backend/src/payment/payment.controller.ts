import {
  Body,
  Req,
  Controller,
  Get,
  Post,
  UseGuards,
} from '@nestjs/common';

import { PaymentService } from './payment.service';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { Roles } from '../auth/roles.decorator';
import { RolesGuard } from '../auth/roles.guard';
import { UserRole } from '@prisma/client';

@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('payment')
export class PaymentController {
  constructor(
    private readonly paymentService: PaymentService,
  ) {}

  // ============================================================
  // CREATE RAZORPAY PAYMENT ORDER
  // POST /payment/create-order
  // ============================================================

  @Post('create-order')
  async createOrder(
    @Req() req: any,
    @Body()
    body: {
      amount: number;
      orderId: number;
    },
  ) {

    return this.paymentService.createOrder(
      Number(body.amount),
      Number(body.orderId),
      req.user,
    );
  }

  // ============================================================
  // VERIFY RAZORPAY PAYMENT
  // POST /payment/verify
  // ============================================================

  @Post('verify')
  async verifyPayment(
    @Req() req: any,
    @Body() body: any,
  ) {

    return this.paymentService.verifyPayment(body, req.user);
  }

  // ============================================================
  // CASH ON DELIVERY
  // POST /payment/cod
  // ============================================================

  @Post('cod')
  async createCOD(
    @Req() req: any,
    @Body()
    body: {
      orderId: number;
    },
  ) {

    return this.paymentService.createCODOrder(
      Number(body.orderId),
      req.user,
    );
  }

  // ============================================================
  // GET ALL PAYMENTS
  // GET /payment/all
  // ============================================================

  @Roles(UserRole.ADMIN)
  @Get('all')
  async getPayments() {
    return this.paymentService.getPayments();
  }
}