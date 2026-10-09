import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { DeliveryPartnerStatus, DeliveryStatus, UserRole } from '@prisma/client';
import * as bcrypt from 'bcrypt';
import { PrismaService } from '../prisma/prisma.service';
import { CreateDeliveryPartnerDto } from './dto/create-delivery-partner.dto';
import { NotificationService } from '../notification/notification.service';

@Injectable()
export class DeliveryService {
  constructor(private readonly prisma: PrismaService, private readonly notifications: NotificationService) {}

  async createPartner(dto: CreateDeliveryPartnerDto) {
    const mobile = dto.mobile.replace(/\D/g, '');
    const email = dto.email?.trim().toLowerCase();

    const existing = await this.prisma.user.findFirst({
      where: { OR: [{ mobile }, ...(email ? [{ email }] : [])] },
    });
    if (existing) throw new ConflictException('A user with this mobile or email already exists.');

    const password = dto.password ? await bcrypt.hash(dto.password, 12) : undefined;
    const partnerCode = await this.generatePartnerCode();

    const user = await this.prisma.user.create({
      data: {
        name: dto.name.trim(),
        mobile,
        email,
        password,
        role: UserRole.DELIVERY_PARTNER,
        isVerified: true,
        deliveryPartner: {
          create: {
            partnerCode,
            status: dto.status ?? DeliveryPartnerStatus.ACTIVE,
            vehicleType: dto.vehicleType,
            vehicleNumber: dto.vehicleNumber,
            licenseNumber: dto.licenseNumber,
            isAvailable: dto.isAvailable ?? false,
          },
        },
      },
      include: { deliveryPartner: true },
    });

    return { success: true, partner: this.sanitizePartner(user) };
  }

  async listPartners() {
    const partners = await this.prisma.deliveryPartner.findMany({
      include: { user: { select: { id: true, name: true, email: true, mobile: true, role: true } } },
      orderBy: { createdAt: 'desc' },
    });
    return partners;
  }

  async updateAvailability(userId: number, isAvailable: boolean) {
    const partner = await this.prisma.deliveryPartner.findUnique({ where: { userId } });
    if (!partner) throw new NotFoundException('Delivery partner profile not found.');
    if (partner.status !== DeliveryPartnerStatus.ACTIVE && isAvailable) {
      throw new BadRequestException('Only active delivery partners can become available.');
    }
    return this.prisma.deliveryPartner.update({
      where: { id: partner.id },
      data: { isAvailable },
      select: { id: true, partnerCode: true, status: true, isAvailable: true },
    });
  }

  async getAssignmentsForPartner(userId: number) {
    const partner = await this.prisma.deliveryPartner.findUnique({ where: { userId } });
    if (!partner) throw new NotFoundException('Delivery partner profile not found.');

    return this.prisma.deliveryAssignment.findMany({
      where: { deliveryPartnerId: partner.id },
      include: {
        order: {
          select: {
            id: true,
            orderNumber: true,
            status: true,
            createdAt: true,
            user: { select: { id: true, name: true, mobile: true } },
            shippingAddress: {
              select: { fullName: true, phone: true, addressLine1: true, addressLine2: true, city: true, state: true, postalCode: true, country: true, landmark: true },
            },
            orderItems: {
              select: { quantity: true, product: { select: { id: true, name: true, brand: true, imageUrl: true } } },
            },
          },
        },
        trackingEvents: { orderBy: { createdAt: 'asc' } },
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  async assignOrder(orderId: number, deliveryPartnerId: number, assignedById: number) {
    const [order, partner] = await Promise.all([
      this.prisma.order.findUnique({ where: { id: orderId } }),
      this.prisma.deliveryPartner.findUnique({ where: { id: deliveryPartnerId } }),
    ]);
    if (!order) throw new NotFoundException('Order not found.');
    if (!partner) throw new NotFoundException('Delivery partner not found.');
    if (partner.status !== DeliveryPartnerStatus.ACTIVE) throw new BadRequestException('Delivery partner is not active.');
    if (['CANCELLED', 'DELIVERED'].includes(order.status.toUpperCase())) throw new BadRequestException('This order cannot be assigned.');

    const assignment = await this.prisma.deliveryAssignment.upsert({
      where: { orderId },
      create: {
        orderId,
        deliveryPartnerId,
        assignedById,
        status: DeliveryStatus.ASSIGNED,
        trackingEvents: { create: { status: DeliveryStatus.ASSIGNED, createdById: assignedById, note: 'Delivery assigned.' } },
      },
      update: {
        deliveryPartnerId,
        assignedById,
        status: DeliveryStatus.ASSIGNED,
        assignedAt: new Date(),
        acceptedAt: null,
        pickedUpAt: null,
        outForDeliveryAt: null,
        deliveredAt: null,
        failedAt: null,
        cancelledAt: null,
        failureReason: null,
        trackingEvents: { create: { status: DeliveryStatus.ASSIGNED, createdById: assignedById, note: 'Delivery reassigned.' } },
      },
      include: {
        order: { select: { id: true, orderNumber: true, status: true, userId: true } },
        deliveryPartner: { select: { id: true, partnerCode: true, status: true, isAvailable: true, user: { select: { id: true, name: true, email: true, mobile: true, role: true } } } },
        trackingEvents: true,
      },
    });

    await this.prisma.order.update({ where: { id: orderId }, data: { status: 'SHIPPED' } });
    await this.notifications.create(partner.userId, 'DELIVERY_ASSIGNED', 'New delivery assigned', `Order #${orderId} has been assigned to you.`, { orderId, assignmentId: assignment.id });
    await this.notifications.create(order.userId, 'ORDER_SHIPPED', 'Your order is on the way', `Order #${orderId} has been assigned for delivery.`, { orderId, assignmentId: assignment.id });
    return { success: true, assignment };
  }

  async updateStatus(userId: number, assignmentId: number, status: DeliveryStatus, latitude?: number, longitude?: number, note?: string) {
    const partner = await this.prisma.deliveryPartner.findUnique({ where: { userId } });
    if (!partner) throw new NotFoundException('Delivery partner profile not found.');

    const assignment = await this.prisma.deliveryAssignment.findFirst({ where: { id: assignmentId, deliveryPartnerId: partner.id } });
    if (!assignment) throw new NotFoundException('Delivery assignment not found.');

    this.validateTransition(assignment.status, status);
    const now = new Date();
    const timestamps: Record<string, Date> = {};
    if (status === DeliveryStatus.ACCEPTED) timestamps.acceptedAt = now;
    if (status === DeliveryStatus.PICKED_UP) timestamps.pickedUpAt = now;
    if (status === DeliveryStatus.OUT_FOR_DELIVERY) timestamps.outForDeliveryAt = now;
    if (status === DeliveryStatus.DELIVERED) timestamps.deliveredAt = now;
    if (status === DeliveryStatus.FAILED) timestamps.failedAt = now;
    if (status === DeliveryStatus.CANCELLED) timestamps.cancelledAt = now;

    const updated = await this.prisma.$transaction(async (tx) => {
      const result = await tx.deliveryAssignment.update({
        where: { id: assignmentId },
        data: {
          status,
          ...timestamps,
          trackingEvents: { create: { status, latitude, longitude, note, createdById: userId } },
        },
        include: {
          order: { select: { id: true, orderNumber: true, status: true, userId: true } },
          trackingEvents: { orderBy: { createdAt: 'asc' } },
        },
      });

      const orderStatus = status === DeliveryStatus.DELIVERED ? 'DELIVERED' : status === DeliveryStatus.OUT_FOR_DELIVERY ? 'SHIPPED' : status === DeliveryStatus.PICKED_UP ? 'PROCESSING' : undefined;
      if (orderStatus) await tx.order.update({ where: { id: assignment.orderId }, data: { status: orderStatus } });
      return result;
    });

    const customerId = updated.order.userId;
    await this.notifications.create(customerId, 'DELIVERY_STATUS', 'Delivery update', `Your order #${assignment.orderId} is now ${status.replaceAll('_', ' ')}.`, { orderId: assignment.orderId, assignmentId });
    return { success: true, assignment: updated };
  }

  async updateLocation(userId: number, latitude: number, longitude: number) {
    if (!Number.isFinite(latitude) || latitude < -90 || latitude > 90 || !Number.isFinite(longitude) || longitude < -180 || longitude > 180) {
      throw new BadRequestException('Invalid coordinates.');
    }
    const partner = await this.prisma.deliveryPartner.findUnique({ where: { userId } });
    if (!partner) throw new NotFoundException('Delivery partner profile not found.');
    return this.prisma.deliveryPartner.update({
      where: { id: partner.id },
      data: { currentLatitude: latitude, currentLongitude: longitude, lastLocationAt: new Date() },
    });
  }

  private validateTransition(current: DeliveryStatus, next: DeliveryStatus) {
    const allowed: Record<DeliveryStatus, DeliveryStatus[]> = {
      ASSIGNED: [DeliveryStatus.ACCEPTED, DeliveryStatus.CANCELLED],
      ACCEPTED: [DeliveryStatus.PICKED_UP, DeliveryStatus.CANCELLED],
      PICKED_UP: [DeliveryStatus.OUT_FOR_DELIVERY, DeliveryStatus.FAILED],
      OUT_FOR_DELIVERY: [DeliveryStatus.DELIVERED, DeliveryStatus.FAILED],
      DELIVERED: [], FAILED: [], CANCELLED: [],
    };
    if (!allowed[current]?.includes(next)) throw new BadRequestException(`Invalid delivery transition: ${current} -> ${next}`);
  }

  private async generatePartnerCode() {
    for (let i = 0; i < 10; i++) {
      const code = `VP-${Date.now().toString(36).toUpperCase()}-${Math.floor(100 + Math.random() * 900)}`;
      const exists = await this.prisma.deliveryPartner.findUnique({ where: { partnerCode: code } });
      if (!exists) return code;
    }
    throw new ConflictException('Unable to generate a delivery partner code.');
  }

  private sanitizePartner(user: any) {
    const { password, ...safe } = user;
    if (safe.deliveryPartner) {
      const { user: _nestedUser, ...partner } = safe.deliveryPartner;
      safe.deliveryPartner = partner;
    }
    return safe;
  }
}
