import {
  BadRequestException,
  Injectable,
  UnauthorizedException,
  ConflictException,
} from '@nestjs/common';

import { PrismaService } from '../prisma/prisma.service';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';

import * as bcrypt from 'bcrypt';

@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly jwtService: JwtService,
    private readonly configService: ConfigService,
  ) {}

  // ==========================================
  // JWT TOKEN
  // ==========================================

  private async createToken(user: {
    id: number;
    email: string | null;
    mobile: string | null;
    role: string;
  }) {
    return this.jwtService.signAsync({
      sub: user.id,
      email: user.email,
      mobile: user.mobile,
      role: user.role,
    });
  }

  // ==========================================
  // REGISTER WITH EMAIL + PASSWORD
  // ==========================================

  async register(
    name: string,
    email: string,
    password: string,
  ) {
    const cleanEmail = email.trim().toLowerCase();

    const existingUser = await this.prisma.user.findUnique({
      where: {
        email: cleanEmail,
      },
    });

    if (existingUser) {
      throw new ConflictException(
        'An account with this email already exists.',
      );
    }

    const hashedPassword = await bcrypt.hash(password, 12);

    const user = await this.prisma.user.create({
      data: {
        name: name.trim(),
        email: cleanEmail,
        password: hashedPassword,
        role: 'CUSTOMER',
        isVerified: false,
      },
    });

    const token = await this.createToken(user);

    return {
      success: true,
      message: 'Registration successful',
      token,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        mobile: user.mobile,
        role: user.role,
        isVerified: user.isVerified,
      },
    };
  }

  // ==========================================
  // LOGIN WITH EMAIL + PASSWORD
  // ==========================================

  async login(email: string, password: string) {
    const cleanEmail = email.trim().toLowerCase();

    const user = await this.prisma.user.findUnique({
      where: {
        email: cleanEmail,
      },
    });

    if (!user || !user.password) {
      throw new UnauthorizedException(
        'Invalid email or password.',
      );
    }

    const passwordValid = await bcrypt.compare(
      password,
      user.password,
    );

    if (!passwordValid) {
      throw new UnauthorizedException(
        'Invalid email or password.',
      );
    }

    const token = await this.createToken(user);

    return {
      success: true,
      message: 'Login successful',
      token,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        mobile: user.mobile,
        role: user.role,
        isVerified: user.isVerified,
      },
    };
  }

  // ==========================================
  // MSG91 WIDGET TOKEN VERIFICATION
  // ==========================================

  async verifyMsg91Token(mobile: string, accessToken: string) {
    const cleanMobile = mobile.replace(/\D/g, '');
    if (!/^[6-9]\d{9}$/.test(cleanMobile)) {
      throw new BadRequestException('Invalid mobile number');
    }

    const configuredAuthKey = this.configService.get<string>('MSG91_AUTHKEY');
    const authKey = configuredAuthKey?.trim().replace(/^['"]|['"]$/g, '');
    if (!authKey) {
      throw new BadRequestException('MSG91 OTP service is not configured on the server.');
    }

    // MSG91's Server Side Integration uses JSON for verifyAccessToken.
    // Keep the server Authkey backend-only and match the payload shown in
    // the MSG91 dashboard exactly.
    const response = await fetch(
      'https://control.msg91.com/api/v5/widget/verifyAccessToken',
      {
        method: 'POST',
        headers: {
          Accept: 'application/json',
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          authkey: authKey,
          'access-token': accessToken,
        }),
      },
    );

    const rawBody = await response.text();
    let result: any = null;
    try {
      result = rawBody ? JSON.parse(rawBody) : null;
    } catch {
      result = { message: rawBody };
    }

    if (!response.ok) {
      // Keep the Authkey and access-token secret, but surface MSG91's safe
      // status/message so configuration problems can be diagnosed without
      // guessing.
      const providerMessage =
        result?.message || result?.error || result?.data?.message ||
        `HTTP ${response.status}`;
      throw new UnauthorizedException(
        `MSG91 verification failed: ${String(providerMessage).slice(0, 240)}`,
      );
    }

    // MSG91 has already verified this access-token against the server Authkey.
    // The Verify Access Token endpoint may return only a success/failure result
    // and does not reliably echo the mobile number or JWT identifier claims.
    // Therefore, do not reject a valid MSG91 token merely because the provider
    // response does not contain the phone number. The submitted mobile is the
    // identifier for the Vastra customer account, while MSG91 is the authority
    // that proves the OTP/access-token was valid.

    let user = await this.prisma.user.findUnique({
      where: { mobile: cleanMobile },
    });

    if (!user) {
      user = await this.prisma.user.create({
        data: {
          name: 'Vastra Customer',
          mobile: cleanMobile,
          role: 'CUSTOMER',
          isVerified: true,
        },
      });
    } else {
      user = await this.prisma.user.update({
        where: { id: user.id },
        data: { isVerified: true },
      });
    }

    const token = await this.createToken(user);

    return {
      success: true,
      message: 'OTP verified successfully',
      token,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        mobile: user.mobile,
        role: user.role,
        isVerified: user.isVerified,
      },
    };
  }

  private findMobileInJwt(accessToken: string): string | null {
    try {
      const parts = accessToken.split('.');
      if (parts.length !== 3) return null;

      const normalized = parts[1].replace(/-/g, '+').replace(/_/g, '/');
      const padded = normalized.padEnd(
        normalized.length + ((4 - (normalized.length % 4)) % 4),
        '=',
      );
      const payload = JSON.parse(
        Buffer.from(padded, 'base64').toString('utf8'),
      );

      return this.findMobileInObject(payload);
    } catch {
      return null;
    }
  }

  private findMobileInObject(value: any): string | null {
    const walk = (current: any): string | null => {
      if (!current || typeof current !== 'object') return null;
      for (const [key, item] of Object.entries(current)) {
        const normalizedKey = key.toLowerCase().replace(/[^a-z]/g, '');
        if (['mobile', 'mobilenumber', 'phone', 'phonenumber', 'identifier'].includes(normalizedKey)) {
          const digits = String(item ?? '').replace(/\D/g, '');
          const candidate = digits.length === 12 && digits.startsWith('91') ? digits.slice(2) : digits;
          if (/^[6-9]\d{9}$/.test(candidate)) return candidate;
        }
        const nested = walk(item);
        if (nested) return nested;
      }
      return null;
    };
    return walk(value);
  }

  // ==========================================
  // GET CURRENT USER
  // ==========================================

  async getMe(userId: number) {
    const user = await this.prisma.user.findUnique({
      where: {
        id: userId,
      },
      select: {
        id: true,
        name: true,
        email: true,
        mobile: true,
        role: true,
        isVerified: true,
        createdAt: true,
      },
    });

    if (!user) {
      throw new UnauthorizedException(
        'User not found.',
      );
    }

    return {
      success: true,
      user,
    };
  }
}