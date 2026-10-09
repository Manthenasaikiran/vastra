import { Body, Controller, Get, Param, ParseIntPipe, Post, Query, Req, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { SocialService } from './social.service';
import { CreatePostDto } from './dto/create-post.dto';
import { CommentDto } from './dto/comment.dto';

@Controller('social')
@UseGuards(JwtAuthGuard)
export class SocialController {
  constructor(private readonly social: SocialService) {}
  @Get('feed') feed(@Req() req: any, @Query('page') page = '1', @Query('limit') limit = '20') { return this.social.feed(req.user.id, Number(page), Number(limit)); }
  @Post('posts') post(@Req() req: any, @Body() dto: CreatePostDto) { return this.social.createPost(req.user.id, dto); }
  @Post('posts/:id/like') like(@Req() req: any, @Param('id', ParseIntPipe) id: number) { return this.social.like(req.user.id, id); }
  @Get('posts/:id/shop') shop(@Req() req: any, @Param('id', ParseIntPipe) id: number) { return this.social.shopThisLook(req.user.id, id); }
  @Get('posts/:id/comments') comments(@Param('id', ParseIntPipe) id: number) { return this.social.comments(id); }
  @Post('posts/:id/comments') comment(@Req() req: any, @Param('id', ParseIntPipe) id: number, @Body() dto: CommentDto) { return this.social.comment(req.user.id, id, dto); }
  @Post('creators/:id/follow') follow(@Req() req: any, @Param('id', ParseIntPipe) id: number) { return this.social.follow(req.user.id, id); }
  @Get('creators/:id') creator(@Req() req: any, @Param('id', ParseIntPipe) id: number) { return this.social.creator(req.user.id, id); }
}
