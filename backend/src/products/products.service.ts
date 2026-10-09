import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateProductDto } from './dto/create-product.dto';

@Injectable()
export class ProductsService {
  constructor(private readonly prisma: PrismaService) {}

  // Create Product
  async create(createProductDto: CreateProductDto, actorId: number) {
    return this.prisma.product.create({
      data: {
        name: createProductDto.name,
        description: createProductDto.description,
        price: createProductDto.price,
        brand: createProductDto.brand,
        stock: createProductDto.stock,
        imageUrl: createProductDto.imageUrl,
        audience: createProductDto.audience?.trim().toUpperCase() || 'UNISEX',
        user: {
          connect: {
            id: actorId,
          },
        },
      },
    });
  }

  // Get All Products
  async findAll(page = 1, limit = 10, audience?: string) {
    const skip = (page - 1) * limit;
    const normalizedAudience = audience?.trim().toUpperCase();
    const where = {
      isActive: true,
      ...(normalizedAudience && ['MEN', 'WOMEN', 'KIDS', 'UNISEX'].includes(normalizedAudience)
        ? { audience: normalizedAudience }
        : {}),
    };

    const products = await this.prisma.product.findMany({
      where,
      skip,
      take: limit,
      orderBy: {
        id: 'asc',
      },
      include: {
        category: { select: { id: true, name: true, slug: true } },
        images: { orderBy: { sortOrder: 'asc' } },
        variants: {
          where: { isActive: true },
          orderBy: { id: 'asc' },
          select: {
            id: true, sku: true, size: true, color: true, colorCode: true,
            pricePaise: true, compareAtPricePaise: true, isActive: true,
            inventory: { select: { quantity: true, reservedQty: true } },
          },
        },
      },
    });

    const total = await this.prisma.product.count({ where });

    return {
      success: true,
      total,
      page,
      limit,
      products,
    };
  }

  // Search Products
  async search(name: string) {
    const products = await this.prisma.product.findMany({
      where: {
        isActive: true,
        name: {
          contains: name ?? '',
          mode: 'insensitive',
        },
      },
      orderBy: {
        id: 'asc',
      },
      include: {
        category: { select: { id: true, name: true, slug: true } },
        images: { orderBy: { sortOrder: 'asc' } },
      },
    });

    return {
      success: true,
      count: products.length,
      products,
    };
  }

  // Get Product By ID
  async findOne(id: number) {
    if (!id || isNaN(id)) {
      throw new NotFoundException('Invalid product id');
    }

    const product = await this.prisma.product.findFirst({
      where: {
        id: Number(id),
        isActive: true,
      },
      include: {
        category: { select: { id: true, name: true, slug: true } },
        images: { orderBy: { sortOrder: 'asc' } },
        variants: {
          where: { isActive: true },
          orderBy: { id: 'asc' },
          select: {
            id: true, sku: true, size: true, color: true, colorCode: true,
            pricePaise: true, compareAtPricePaise: true, isActive: true,
            inventory: { select: { quantity: true, reservedQty: true } },
          },
        },
      },
    });

    if (!product) {
      throw new NotFoundException('Product not found');
    }

    return {
      success: true,
      product,
    };
  }

  // Update Product
  async update(id: number, updateProductDto: CreateProductDto) {
    await this.findOne(id);

    return this.prisma.product.update({
      where: {
        id: Number(id),
      },
      data: {
        name: updateProductDto.name,
        description: updateProductDto.description,
        price: updateProductDto.price,
        brand: updateProductDto.brand,
        stock: updateProductDto.stock,
        imageUrl: updateProductDto.imageUrl,
        audience: updateProductDto.audience?.trim().toUpperCase() || 'UNISEX',
      },
    });
  }

  // Delete Product
  async delete(id: number) {
    await this.findOne(id);

    await this.prisma.product.delete({
      where: {
        id: Number(id),
      },
    });

    return {
      success: true,
      message: 'Product deleted successfully',
    };
  }
}