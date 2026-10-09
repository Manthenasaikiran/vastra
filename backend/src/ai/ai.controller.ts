import { BadRequestException, Body, Controller, Delete, Get, Param, ParseIntPipe, Post, Put, Req, UploadedFile, UseGuards, UseInterceptors } from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { memoryStorage } from 'multer';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { AiService } from './ai.service';
import { VisionService } from './vision.service';
import { ProfileDto } from './dto/profile.dto';
import { StyleRequestDto } from './dto/style-request.dto';
import { WardrobeDto } from './dto/wardrobe.dto';
import { SaveLookDto } from './dto/save-look.dto';

@Controller('ai')
@UseGuards(JwtAuthGuard)
export class AiController {
  constructor(private readonly ai: AiService, private readonly vision: VisionService) {}
  @Get('profile') profile(@Req() req: any) { return this.ai.profile(req.user.id); }
  @Put('profile') upsertProfile(@Req() req: any, @Body() dto: ProfileDto) { return this.ai.upsertProfile(req.user.id, dto); }
  @Get('wardrobe') wardrobe(@Req() req: any) { return this.ai.wardrobe(req.user.id); }
  @Post('wardrobe') addWardrobe(@Req() req: any, @Body() dto: WardrobeDto) { return this.ai.addWardrobe(req.user.id, dto); }
  @Delete('wardrobe/:id') deleteWardrobe(@Req() req: any, @Param('id', ParseIntPipe) id: number) { return this.ai.deleteWardrobe(req.user.id, id); }
  @Get('looks') looks(@Req() req: any) { return this.ai.savedLooks(req.user.id); }
  @Post('looks') saveLook(@Req() req: any, @Body() dto: SaveLookDto) { return this.ai.saveLook(req.user.id, dto); }

  @Post('visual-search')
  @UseInterceptors(FileInterceptor('image', { storage: memoryStorage(), limits: { fileSize: 8 * 1024 * 1024 }, fileFilter: (_req, file, cb) => cb(null, /^image\/(jpeg|png|webp)$/.test(file.mimetype)) }))
  async visualSearch(@UploadedFile() image: Express.Multer.File, @Body('query') query?: string) {
    if (!image) throw new BadRequestException('Please upload a JPG, PNG or WebP image.');
    return this.vision.run('VISUAL_SEARCH', image, { query: query || '' });
  }

  @Post('try-on')
  @UseInterceptors(FileInterceptor('image', { storage: memoryStorage(), limits: { fileSize: 8 * 1024 * 1024 }, fileFilter: (_req, file, cb) => cb(null, /^image\/(jpeg|png|webp)$/.test(file.mimetype)) }))
  async tryOn(@UploadedFile() image: Express.Multer.File, @Body() body: { garmentImageUrl?: string; garmentId?: string; prompt?: string }) {
    if (!image) throw new BadRequestException('Please upload a clear photo first.');
    if (!body?.garmentImageUrl && !body?.garmentId) throw new BadRequestException('Choose a garment before starting try-on.');
    return this.vision.run('TRY_ON', image, body || {});
  }

  @Post('multimodal-style')
  @UseInterceptors(FileInterceptor('image', { storage: memoryStorage(), limits: { fileSize: 8 * 1024 * 1024 }, fileFilter: (_req, file, cb) => cb(null, /^image\/(jpeg|png|webp)$/.test(file.mimetype)) }))
  async multimodalStyle(@Req() req: any, @UploadedFile() image: Express.Multer.File, @Body() body: { occasion?: string; prompt?: string; budgetPaise?: string; garmentId?: string }) {
    if (!body?.occasion && !body?.prompt) throw new BadRequestException('Tell Vastra what you are dressing for.');
    return this.ai.multimodalStyle(req.user.id, body || {}, image);
  }

  @Post('style') style(@Req() req: any, @Body() dto: StyleRequestDto) { return this.ai.style(req.user.id, dto); }
  @Get('daily-feed') dailyFeed(@Req() req: any) { return this.ai.dailyFeed(req.user.id); }
  @Get('personalized-home') personalizedHome(@Req() req: any) { return this.ai.personalizedHome(req.user.id); }
  @Post('interaction') interaction(@Req() req: any, @Body() dto: { productId: number; action: string; context?: string }) { return this.ai.interaction(req.user.id, dto); }
}
