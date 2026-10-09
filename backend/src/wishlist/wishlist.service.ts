import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateWishlistDto } from './dto/create-wishlist.dto';

@Injectable()
export class WishlistService {
  constructor(private prisma: PrismaService) {}

  async create(createWishlistDto: CreateWishlistDto) {
    return this.prisma.wishlist.create({
      data: { userId: createWishlistDto.userId!, productId: createWishlistDto.productId },
    });
  }

  async findByUser(userId: number) {
    return this.prisma.wishlist.findMany({
      where: { userId },
      include: { product: true },
    });
  }

  async remove(id: number, userId: number) {
    const item = await this.prisma.wishlist.findFirst({ where: { id, userId } });
    if (!item) throw new NotFoundException('Wishlist item not found.');
    return this.prisma.wishlist.delete({ where: { id } });
  }
}