import { Body, Controller, Get, Post, Put, Req, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { CreatorService } from './creator.service';
import { UpdateCreatorDto } from './dto/update-creator.dto';
import { CreateCollectionDto } from './dto/create-collection.dto';

@Controller('creator')
@UseGuards(JwtAuthGuard)
export class CreatorController {
  constructor(private readonly creator: CreatorService) {}
  @Get('me') me(@Req() req: any) { return this.creator.me(req.user.id); }
  @Put('profile') update(@Req() req: any, @Body() dto: UpdateCreatorDto) { return this.creator.update(req.user.id, dto); }
  @Post('collections') collection(@Req() req: any, @Body() dto: CreateCollectionDto) { return this.creator.createCollection(req.user.id, dto); }
  @Post('referral') referral(@Req() req: any, @Body() body: { postId?: number; collectionId?: number }) { return this.creator.referral(req.user.id, body || {}); }
}
