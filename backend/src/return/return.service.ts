import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { NotificationService } from '../notification/notification.service';

@Injectable()
export class ReturnService {
  constructor(private readonly prisma: PrismaService, private readonly notifications: NotificationService) {}

  async request(userId: number, orderId: number, reason: string, details?: string) {
    const order = await this.prisma.order.findUnique({ where: { id: orderId }, include: { returnRequests: true } });
    if (!order || order.userId !== userId) throw new NotFoundException('Order not found.');
    if (order.status !== 'DELIVERED') throw new BadRequestException('Only delivered orders can be returned.');
    if (!reason?.trim()) throw new BadRequestException('Return reason is required.');
    const active = order.returnRequests.some(r => ['REQUESTED','APPROVED','PICKED_UP'].includes(r.status));
    if (active) throw new BadRequestException('A return is already in progress for this order.');
    const created = await this.prisma.returnRequest.create({ data: { orderId, userId, reason: reason.trim(), details: details?.trim() } });
    await this.notifications.create(userId, 'RETURN_REQUESTED', 'Return request submitted', `Your return request for order #${order.orderNumber ?? orderId} has been submitted.`, { orderId, returnRequestId: created.id });
    return created;
  }

  async mine(userId: number) {
    return this.prisma.returnRequest.findMany({ where: { userId }, include: { order: { select: { id: true, orderNumber: true, status: true } }, refunds: true }, orderBy: { createdAt: 'desc' } });
  }

  async all() {
    return this.prisma.returnRequest.findMany({ include: { order: true, user: { select: { id: true, name: true, mobile: true, email: true } }, refunds: true }, orderBy: { createdAt: 'desc' } });
  }

  async updateStatus(id: number, status: 'APPROVED'|'REJECTED'|'PICKED_UP'|'COMPLETED'|'CANCELLED') {
    const item = await this.prisma.returnRequest.findUnique({ where: { id } });
    if (!item) throw new NotFoundException('Return request not found.');
    const data: any = { status };
    if (status === 'APPROVED') data.approvedAt = new Date();
    if (status === 'REJECTED') data.rejectedAt = new Date();
    if (status === 'COMPLETED') data.completedAt = new Date();
    const updated = await this.prisma.returnRequest.update({ where: { id }, data });
    await this.notifications.create(item.userId, 'RETURN_STATUS', 'Return request updated', `Your return request for order #${item.orderId} is now ${status.replaceAll('_', ' ')}.`, { orderId: item.orderId, returnRequestId: id, status });
    return updated;
  }

  async createRefund(returnRequestId: number, amountPaise: number, reason?: string) {
    if (!Number.isInteger(amountPaise) || amountPaise <= 0) throw new BadRequestException('Invalid refund amount.');
    const rr = await this.prisma.returnRequest.findUnique({ where: { id: returnRequestId } });
    if (!rr) throw new NotFoundException('Return request not found.');
    const refund = await this.prisma.refund.create({ data: { orderId: rr.orderId, returnRequestId, amountPaise, reason } });
    await this.notifications.create(rr.userId, 'REFUND_CREATED', 'Refund initiated', `A refund of ₹${(amountPaise / 100).toLocaleString('en-IN')} has been initiated for order #${rr.orderId}.`, { orderId: rr.orderId, returnRequestId, refundId: refund.id });
    return refund;
  }
}
