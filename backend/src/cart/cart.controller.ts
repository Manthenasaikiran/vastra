import {
  BadRequestException,
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseIntPipe,
  Patch,
  Post,
  Req,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { Request } from 'express';

import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { CartService } from './cart.service';
import { CreateCartDto } from './dto/create-cart.dto';
import { UpdateCartDto } from './dto/update-cart.dto';

@ApiTags('Cart')
@ApiBearerAuth('access-token')
@UseGuards(JwtAuthGuard)
@Controller('cart')
export class CartController {
  constructor(private readonly cartService: CartService) {}

  private getUserId(req: Request): number {
    const user = req.user as any;
    const rawUserId = user?.userId ?? user?.id ?? user?.sub;
    const userId = Number(rawUserId);

    if (!Number.isInteger(userId) || userId <= 0) {
      throw new BadRequestException('User ID not found in JWT token');
    }

    return userId;
  }

  @Post()
  async addToCart(
    @Req() req: Request,
    @Body() createCartDto: CreateCartDto,
  ) {
    return this.cartService.addToCart(this.getUserId(req), createCartDto);
  }

  @Get()
  async getCart(@Req() req: Request) {
    return this.cartService.getCart(this.getUserId(req));
  }

  @Patch(':id')
  async updateCartQuantity(
    @Req() req: Request,
    @Param('id', ParseIntPipe) id: number,
    @Body() body: UpdateCartDto,
  ) {
    return this.cartService.updateQuantity(
      this.getUserId(req),
      id,
      body.quantity,
    );
  }

  @Delete(':id')
  async deleteCart(
    @Req() req: Request,
    @Param('id', ParseIntPipe) id: number,
  ) {
    return this.cartService.deleteCart(this.getUserId(req), id);
  }
}
