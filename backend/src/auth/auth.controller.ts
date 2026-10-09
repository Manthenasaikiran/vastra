import {
  Body,
  Controller,
  Get,
  Post,
  Req,
  UseGuards,
} from '@nestjs/common';

import { AuthService } from './auth.service';

import { RegisterDto } from './dto/register.dto';
import { LoginDto } from './dto/login.dto';
import { VerifyMsg91TokenDto } from './dto/verify-msg91-token.dto';

import { JwtAuthGuard } from './jwt-auth.guard';

@Controller('auth')
export class AuthController {
  constructor(
    private readonly authService: AuthService,
  ) {}

  // ==========================================
  // REGISTER
  // ==========================================

  @Post('register')
  async register(@Body() dto: RegisterDto) {
    return this.authService.register(
      dto.name,
      dto.email,
      dto.password,
    );
  }

  // ==========================================
  // EMAIL LOGIN
  // ==========================================

  @Post('login')
  async login(@Body() dto: LoginDto) {
    return this.authService.login(
      dto.email,
      dto.password,
    );
  }

  // ==========================================
  // MSG91 VERIFIED TOKEN -> VASTRA SESSION
  // ==========================================

  @Post('verify-msg91-token')
  async verifyMsg91Token(@Body() dto: VerifyMsg91TokenDto) {
    return this.authService.verifyMsg91Token(
      dto.mobile,
      dto.accessToken,
    );
  }

  // ==========================================
  // CURRENT USER
  // ==========================================

  @UseGuards(JwtAuthGuard)
  @Get('me')
  async getMe(@Req() req: any) {
    return this.authService.getMe(
      req.user.id,
    );
  }
}