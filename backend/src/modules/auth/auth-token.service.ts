import { Injectable, type OnModuleInit } from '@nestjs/common';
import type { Prisma } from '@prisma/client';
import { createHmac, randomBytes } from 'crypto';
import type { Request, Response } from 'express';
import jwt from 'jsonwebtoken';
import {
  ACCESS_TOKEN_COOKIE,
  AUTH_PRESENT_COOKIE,
  REFRESH_TOKEN_COOKIE,
  type JwtPayload,
  type Role,
} from '@smart-campus/shared';
import { isHttpsRequest } from '../../common/utils/request-meta';
import { PrismaService } from '../../prisma/prisma.service';

export const ACCESS_TOKEN_TTL_SECONDS = 15 * 60;
export const REFRESH_TOKEN_TTL_SECONDS = 7 * 24 * 60 * 60;
const REFRESH_TOKEN_TTL_MS = REFRESH_TOKEN_TTL_SECONDS * 1000;

export interface AuthUserSource {
  id: string;
  email: string;
  name: string;
  role: string;
  departmentId?: string | null;
  isManager?: boolean | null;
}

const MIN_PROD_SECRET_LENGTH = 32;

@Injectable()
export class AuthTokenService implements OnModuleInit {
  private warnedDevRefreshFallback = false;

  constructor(private readonly prisma: PrismaService) {}

  onModuleInit(): void {
    if (process.env.NODE_ENV === 'production') {
      this.getJwtSecret();
      this.getRefreshTokenSecret();
    }
  }

  private getJwtSecret(): string {
    const secret = process.env.JWT_SECRET?.trim();
    if (!secret) {
      throw new Error('JWT_SECRET must be configured.');
    }
    if (process.env.NODE_ENV === 'production' && secret.length < MIN_PROD_SECRET_LENGTH) {
      throw new Error(
        `JWT_SECRET must be at least ${MIN_PROD_SECRET_LENGTH} characters in production.`,
      );
    }
    return secret;
  }

  private getRefreshTokenSecret(): string {
    const jwtSecret = this.getJwtSecret();
    const refreshSecret = process.env.REFRESH_TOKEN_SECRET?.trim();

    if (process.env.NODE_ENV === 'production') {
      if (!refreshSecret) {
        throw new Error('REFRESH_TOKEN_SECRET must be configured in production.');
      }
      if (refreshSecret.length < MIN_PROD_SECRET_LENGTH) {
        throw new Error(
          `REFRESH_TOKEN_SECRET must be at least ${MIN_PROD_SECRET_LENGTH} characters in production.`,
        );
      }
      if (refreshSecret === jwtSecret) {
        throw new Error(
          'REFRESH_TOKEN_SECRET must be distinct from JWT_SECRET in production.',
        );
      }
      return refreshSecret;
    }

    if (refreshSecret) {
      if (refreshSecret === jwtSecret) {
        return createHmac('sha256', refreshSecret)
          .update('smart-campus:refresh-token-separated')
          .digest('hex');
      }
      return refreshSecret;
    }

    if (!this.warnedDevRefreshFallback) {
      this.warnedDevRefreshFallback = true;
      console.warn(
        'REFRESH_TOKEN_SECRET is not set; deriving a domain-separated key for non-production use.',
      );
    }
    return createHmac('sha256', jwtSecret)
      .update('smart-campus:refresh-token-dev-only')
      .digest('hex');
  }

  normalizeEmail(email: string): string {
    return email.trim().toLowerCase();
  }

  serializeAuthUser(user: AuthUserSource) {
    return {
      id: user.id,
      email: user.email,
      name: user.name,
      role: user.role,
      departmentId: user.departmentId ?? null,
      isManager: Boolean(user.isManager),
    };
  }

  hashRefreshToken(token: string): string {
    return createHmac('sha256', this.getRefreshTokenSecret()).update(token).digest('hex');
  }

  async generateTokenPair(
    user: { id: string; email: string; role: Role; tokenVersion?: number },
    ipAddress?: string,
    userAgent?: string,
    db: Prisma.TransactionClient | PrismaService = this.prisma,
  ) {
    const payload: JwtPayload = {
      email: user.email,
      sub: user.id,
      role: user.role,
      tokenVersion: user.tokenVersion ?? 0,
    };

    const accessToken = jwt.sign(payload, this.getJwtSecret(), {
      algorithm: 'HS256',
      expiresIn: ACCESS_TOKEN_TTL_SECONDS,
    });

    const refreshTokenPlain = randomBytes(32).toString('hex');
    const refreshTokenHash = this.hashRefreshToken(refreshTokenPlain);
    const expiresAt = new Date(Date.now() + REFRESH_TOKEN_TTL_MS);

    const stored = await db.refreshToken.create({
      data: {
        tokenHash: refreshTokenHash,
        userId: user.id,
        expiresAt,
        ipAddress: ipAddress || null,
        userAgent: userAgent || null,
      },
    });

    return {
      accessToken,
      refreshToken: refreshTokenPlain,
      refreshTokenId: stored.id,
    };
  }

  setAuthCookies(
    res: Response,
    tokens: { accessToken: string; refreshToken: string },
    req?: Request,
  ) {
    const secure = isHttpsRequest(req);

    // Keep the cookie alive for the refresh window while the JWT exp stays 15m so
    // Next.js proxy can still verify the expired signature before deferring to refresh.
    res.cookie(ACCESS_TOKEN_COOKIE, tokens.accessToken, {
      httpOnly: true,
      secure,
      sameSite: 'lax',
      path: '/',
      maxAge: REFRESH_TOKEN_TTL_SECONDS * 1000,
    });

    res.cookie(REFRESH_TOKEN_COOKIE, tokens.refreshToken, {
      httpOnly: true,
      secure,
      sameSite: 'lax',
      path: '/',
      maxAge: REFRESH_TOKEN_TTL_SECONDS * 1000,
    });

    res.cookie(AUTH_PRESENT_COOKIE, '1', {
      httpOnly: false,
      secure,
      sameSite: 'lax',
      path: '/',
      maxAge: REFRESH_TOKEN_TTL_SECONDS * 1000,
    });
  }

  clearAuthCookies(res: Response, req?: Request) {
    const secure = isHttpsRequest(req);
    for (const name of [ACCESS_TOKEN_COOKIE, REFRESH_TOKEN_COOKIE, AUTH_PRESENT_COOKIE]) {
      res.cookie(name, '', {
        httpOnly: name !== AUTH_PRESENT_COOKIE,
        secure,
        sameSite: 'lax',
        path: '/',
        maxAge: 0,
      });
    }
  }

  async recordLoginHistorySafely(
    userId: string,
    ipAddress: string,
    userAgent?: string,
  ): Promise<void> {
    try {
      await this.prisma.loginHistory.create({
        data: {
          userId,
          ipAddress: ipAddress || 'unknown',
          userAgent: userAgent || null,
        },
      });
    } catch (error) {
      console.warn('Login history write skipped:', error);
    }
  }
}
