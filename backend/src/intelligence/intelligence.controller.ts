import { Body, Controller, Get, Post, Req, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { IntelligenceService } from './intelligence.service';

@Controller('intelligence')
@UseGuards(JwtAuthGuard)
export class IntelligenceController {
  constructor(private readonly intelligence: IntelligenceService) {}

  @Post('event') event(@Req() req: any, @Body() body: any) {
    return this.intelligence.track(req.user.id, body);
  }

  @Post('context') context(@Req() req: any, @Body() body: any) {
    return this.intelligence.setContext(req.user.id, body);
  }

  @Get('feed') feed(@Req() req: any) {
    return this.intelligence.feed(req.user.id);
  }
}
