import { Injectable } from '@nestjs/common';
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

@Injectable()
export class AuthTokenService {
  constructor(private readonly prisma: PrismaService) {}

  private getJwtSecret(): string {
    if (!process.env.JWT_SECRET) {
      throw new Error('JWT_SECRET must be configured.');
    }
    return process.env.JWT_SECRET;
  }

  private getRefreshTokenSecret(): string {
    return process.env.REFRESH_TOKEN_SECRET || this.getJwtSecret();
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

    res.cookie(ACCESS_TOKEN_COOKIE, tokens.accessToken, {
      httpOnly: true,
      secure,
      sameSite: 'lax',
      path: '/',
      maxAge: ACCESS_TOKEN_TTL_SECONDS * 1000,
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
