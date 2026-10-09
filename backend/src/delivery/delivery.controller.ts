import { Body, Controller, Get, Param, ParseIntPipe, Patch, Post, Req, UseGuards } from '@nestjs/common';
import { UserRole } from '@prisma/client';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { Roles } from '../auth/roles.decorator';
import { RolesGuard } from '../auth/roles.guard';
import { AssignDeliveryDto } from './dto/assign-delivery.dto';
import { CreateDeliveryPartnerDto } from './dto/create-delivery-partner.dto';
import { UpdateDeliveryStatusDto } from './dto/update-delivery-status.dto';
import { UpdateAvailabilityDto } from './dto/update-availability.dto';
import { UpdateLocationDto } from './dto/update-location.dto';
import { DeliveryService } from './delivery.service';

@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('delivery')
export class DeliveryController {
  constructor(private readonly deliveryService: DeliveryService) {}

  @Post('partners')
  @Roles(UserRole.ADMIN)
  createPartner(@Body() dto: CreateDeliveryPartnerDto) {
    return this.deliveryService.createPartner(dto);
  }

  @Get('partners')
  @Roles(UserRole.ADMIN)
  listPartners() {
    return this.deliveryService.listPartners();
  }

  @Post('orders/:orderId/assign')
  @Roles(UserRole.ADMIN)
  assignOrder(@Param('orderId', ParseIntPipe) orderId: number, @Body() dto: AssignDeliveryDto, @Req() req: any) {
    return this.deliveryService.assignOrder(orderId, dto.deliveryPartnerId, req.user.id);
  }

  @Get('assignments')
  @Roles(UserRole.DELIVERY_PARTNER)
  getMyAssignments(@Req() req: any) {
    return this.deliveryService.getAssignmentsForPartner(req.user.id);
  }

  @Patch('availability')
  @Roles(UserRole.DELIVERY_PARTNER)
  updateAvailability(@Body() dto: UpdateAvailabilityDto, @Req() req: any) {
    return this.deliveryService.updateAvailability(req.user.id, dto.isAvailable);
  }

  @Patch('assignments/:id/status')
  @Roles(UserRole.DELIVERY_PARTNER)
  updateStatus(@Param('id', ParseIntPipe) id: number, @Body() dto: UpdateDeliveryStatusDto, @Req() req: any) {
    return this.deliveryService.updateStatus(req.user.id, id, dto.status, dto.latitude, dto.longitude, dto.note);
  }

  @Patch('location')
  @Roles(UserRole.DELIVERY_PARTNER)
  updateLocation(@Body() dto: UpdateLocationDto, @Req() req: any) {
    return this.deliveryService.updateLocation(req.user.id, dto.latitude, dto.longitude);
  }
}
