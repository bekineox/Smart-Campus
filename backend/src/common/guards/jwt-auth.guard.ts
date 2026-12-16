import {
  CanActivate,
  ExecutionContext,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import type { Request } from 'express';
import jwt from 'jsonwebtoken';
import {
  ACCESS_TOKEN_COOKIE,
  COOKIE_AUTH_TOKEN_MARKER,
  type AuthenticatedUser,
  type JwtPayload,
} from '@smart-campus/shared';
import { PrismaService } from '../../prisma/prisma.service';
import { IS_PUBLIC_KEY } from '../decorators/public.decorator';

const GUARD_USER_CACHE_TTL_MS = 5_000;
const MAX_GUARD_CACHE_ENTRIES = 1000;

interface CachedGuardUser extends AuthenticatedUser {
  isActive: boolean;
  tokenVersion: number;
}

@Injectable()
export class JwtAuthGuard implements CanActivate {
  private readonly userCache = new Map<string, { user: CachedGuardUser | null; expiresAt: number }>();
  private readonly inFlightUserLookups = new Map<string, Promise<CachedGuardUser | null>>();

  constructor(
    private readonly reflector: Reflector,
    private readonly prisma: PrismaService,
  ) {}

  private async fetchUserById(userId: string): Promise<CachedGuardUser | null> {
    const dbUser = await this.prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        email: true,
        name: true,
        role: true,
        departmentId: true,
        isManager: true,
        isActive: true,
        tokenVersion: true,
      },
    });
    if (!dbUser) return null;
    return {
      id: dbUser.id,
      email: dbUser.email,
      name: dbUser.name,
      role: dbUser.role,
      departmentId: dbUser.departmentId,
      isManager: dbUser.isManager,
      isActive: dbUser.isActive,
      tokenVersion: dbUser.tokenVersion,
    };
  }

  private async lookupUserById(userId: string, forceRefresh = false): Promise<CachedGuardUser | null> {
    const isTestEnv = process.env.NODE_ENV === 'test';
    if (isTestEnv) {
      return this.fetchUserById(userId);
    }

    if (!forceRefresh) {
      const cached = this.userCache.get(userId);
      if (cached && Date.now() < cached.expiresAt) {
        return cached.user;
      }
      if (cached) {
        this.userCache.delete(userId);
      }
    } else {
      this.userCache.delete(userId);
    }

    const existingFlight = this.inFlightUserLookups.get(userId);
    if (existingFlight && !forceRefresh) {
      return existingFlight;
    }

    const promise = this.fetchUserById(userId)
      .then((user) => {
        if (this.userCache.size >= MAX_GUARD_CACHE_ENTRIES) {
          const oldestKey = this.userCache.keys().next().value;
          if (oldestKey !== undefined) {
            this.userCache.delete(oldestKey);
          }
        }
        this.userCache.set(userId, {
          user,
          expiresAt: Date.now() + GUARD_USER_CACHE_TTL_MS,
        });
        return user;
      })
      .finally(() => {
        this.inFlightUserLookups.delete(userId);
      });

    this.inFlightUserLookups.set(userId, promise);
    return promise;
  }

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const isPublic = this.reflector.getAllAndOverride<boolean>(IS_PUBLIC_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);
    if (isPublic) {
      return true;
    }

    const request = context.switchToHttp().getRequest<Request & { user?: AuthenticatedUser }>();
    const user = await this.resolveUserFromRequest(request);
    if (!user) {
      throw new UnauthorizedException('Unauthorized');
    }

    request.user = user;
    return true;
  }

  async resolveUserFromRequest(request: Request): Promise<AuthenticatedUser | null> {
    const authHeader = request.headers.authorization;
    const bearerToken = authHeader?.startsWith('Bearer ') ? authHeader.slice(7) : null;
    const cookieToken =
      typeof request.cookies?.[ACCESS_TOKEN_COOKIE] === 'string'
        ? request.cookies[ACCESS_TOKEN_COOKIE]
        : null;

    const candidates: string[] = [];
    for (const token of [bearerToken, cookieToken]) {
      if (
        token &&
        token !== COOKIE_AUTH_TOKEN_MARKER &&
        token !== 'null' &&
        token !== 'undefined' &&
        !candidates.includes(token)
      ) {
        candidates.push(token);
      }
    }

    const secret = process.env.JWT_SECRET?.trim();
    if (!secret || candidates.length === 0) {
      return null;
    }

    for (const token of candidates) {
      try {
        const payload = jwt.verify(token, secret, { algorithms: ['HS256'] }) as JwtPayload & {
          purpose?: unknown;
        };
        if (
          !payload ||
          payload.purpose !== undefined ||
          typeof payload.sub !== 'string' ||
          payload.sub.length === 0
        ) {
          continue;
        }
        let user = await this.lookupUserById(payload.sub);

        if (user && user.tokenVersion !== (payload.tokenVersion ?? 0)) {
          user = await this.lookupUserById(payload.sub, true);
        }

        if (!user || user.isActive === false) {
          continue;
        }

        if (user.tokenVersion !== (payload.tokenVersion ?? 0)) {
          continue;
        }

        return {
          id: user.id,
          email: user.email,
          name: user.name,
          role: user.role,
          departmentId: user.departmentId,
          isManager: user.isManager,
          tokenVersion: user.tokenVersion,
        };
      } catch {
        // Try next token candidate
      }
    }

    return null;
  }
}
