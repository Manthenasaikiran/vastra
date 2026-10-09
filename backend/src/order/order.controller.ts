import { Body, Controller, Delete, Get, Param, Patch, Post, Req, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { UserRole } from '@prisma/client';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { Roles } from '../auth/roles.decorator';
import { RolesGuard } from '../auth/roles.guard';
import { OrderService } from './order.service';
import { CreateOrderDto } from './dto/create-order.dto';
import { CheckoutDto } from './dto/checkout.dto';

@ApiTags('Orders')
@ApiBearerAuth('access-token')
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('orders')
export class OrderController {
  constructor(private readonly orderService: OrderService) {}

  @Post()
  @Roles(UserRole.CUSTOMER)
  create(@Req() req: any, @Body() dto: CreateOrderDto) {
    return this.orderService.create({ ...dto, userId: req.user.id });
  }

  @Post('checkout')
  @Roles(UserRole.CUSTOMER)
  checkout(@Req() req: any, @Body() dto: CheckoutDto) {
    return this.orderService.checkout(req.user.id, dto);
  }

  @Get()
  @Roles(UserRole.ADMIN)
  findAll() {
    return this.orderService.findAll();
  }

  @Get('mine')
  @Roles(UserRole.CUSTOMER)
  findMine(@Req() req: any) {
    return this.orderService.findByUser(req.user.id);
  }

  @Get(':id/tracking')
  @Roles(UserRole.CUSTOMER, UserRole.ADMIN)
  tracking(@Param('id') id: string, @Req() req: any) {
    return this.orderService.getTracking(Number(id), req.user);
  }

  @Get(':id')
  @Roles(UserRole.CUSTOMER, UserRole.ADMIN)
  findOne(@Param('id') id: string, @Req() req: any) {
    return this.orderService.findOne(Number(id), req.user);
  }

  @Patch(':id/cancel')
  @Roles(UserRole.CUSTOMER, UserRole.ADMIN)
  cancelOrder(@Param('id') id: string, @Req() req: any) {
    return this.orderService.cancelOrder(Number(id), req.user);
  }

  @Patch(':id/status/:status')
  @Roles(UserRole.ADMIN)
  updateStatus(@Param('id') id: string, @Param('status') status: string) {
    return this.orderService.updateStatus(Number(id), status);
  }

  @Delete(':id')
  @Roles(UserRole.ADMIN)
  remove(@Param('id') id: string) {
    return this.orderService.delete(Number(id));
  }
}
