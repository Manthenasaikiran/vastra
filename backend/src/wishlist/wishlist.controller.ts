import {
  Body,
  Req,
  ForbiddenException,
  Controller,
  Delete,
  Get,
  Param,
  Post,
  UseGuards,
} from '@nestjs/common';
import { WishlistService } from './wishlist.service';
import { CreateWishlistDto } from './dto/create-wishlist.dto';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';

@UseGuards(JwtAuthGuard)
@Controller('wishlist')
export class WishlistController {
  constructor(private readonly wishlistService: WishlistService) {}

  @Post()
  add(@Req() req: any, @Body() dto: CreateWishlistDto) {
    return this.wishlistService.create({ ...dto, userId: req.user.id });
  }

  @Get()
  findAll(@Req() req: any) {
    return this.wishlistService.findByUser(req.user.id);
  }

  @Delete(':id')
  remove(@Req() req: any, @Param('id') id: string) {
    return this.wishlistService.remove(Number(id), req.user.id);
  }
}