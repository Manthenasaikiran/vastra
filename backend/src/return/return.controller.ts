import { Body, Controller, Get, Param, ParseIntPipe, Patch, Post, Req, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { UserRole } from '@prisma/client';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { Roles } from '../auth/roles.decorator';
import { RolesGuard } from '../auth/roles.guard';
import { ReturnService } from './return.service';

@ApiTags('Returns')
@ApiBearerAuth('access-token')
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('returns')
export class ReturnController {
  constructor(private readonly returns: ReturnService) {}

  @Post()
  @Roles(UserRole.CUSTOMER)
  request(@Req() req: any, @Body() body: { orderId: number; reason: string; details?: string }) { return this.returns.request(req.user.id, Number(body.orderId), body.reason, body.details); }

  @Get('mine')
  @Roles(UserRole.CUSTOMER)
  mine(@Req() req: any) { return this.returns.mine(req.user.id); }

  @Get()
  @Roles(UserRole.ADMIN)
  all() { return this.returns.all(); }

  @Patch(':id/status')
  @Roles(UserRole.ADMIN)
  updateStatus(@Param('id', ParseIntPipe) id: number, @Body() body: { status: any }) { return this.returns.updateStatus(id, body.status); }

  @Post(':id/refund')
  @Roles(UserRole.ADMIN)
  refund(@Param('id', ParseIntPipe) id: number, @Body() body: { amountPaise: number; reason?: string }) { return this.returns.createRefund(id, Number(body.amountPaise), body.reason); }
}
