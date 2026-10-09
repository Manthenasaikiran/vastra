import { Injectable, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PassportStrategy } from '@nestjs/passport';
import { ExtractJwt, Strategy } from 'passport-jwt';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy) {
  constructor(
    private readonly configService: ConfigService,
    private readonly prisma: PrismaService,
  ) {
    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      ignoreExpiration: false,
      secretOrKey: configService.get<string>('JWT_SECRET')!,
    });
  }

  async validate(payload: any) {
    const id = Number(payload.sub);
    if (!Number.isInteger(id) || id <= 0) {
      throw new UnauthorizedException('Invalid authentication token.');
    }

    const user = await this.prisma.user.findUnique({
      where: { id },
      select: { id: true, email: true, mobile: true, role: true, isVerified: true },
    });

    if (!user) throw new UnauthorizedException('User account no longer exists.');

    // Role is deliberately loaded from the database rather than trusted from the JWT.
    // This makes role changes/revocation effective without waiting for a long-lived token to expire.
    return user;
  }
}
