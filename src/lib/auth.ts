import jwt from 'jsonwebtoken';
import { randomBytes, createHmac } from 'crypto';
import { prisma } from './prisma';
import { Role } from '@prisma/client';

const JWT_SECRET = process.env.JWT_SECRET || 'super-secret-key-for-development-only';
const REFRESH_TOKEN_SECRET = process.env.REFRESH_TOKEN_SECRET || JWT_SECRET;
const REFRESH_TOKEN_TTL_MS = 7 * 24 * 60 * 60 * 1000;

export function hashRefreshToken(token: string): string {
  return createHmac('sha256', REFRESH_TOKEN_SECRET).update(token).digest('hex');
}

export interface JwtPayload {
  email: string;
  sub: string;
  role: Role;
  tokenVersion: number;
  iat?: number;
  exp?: number;
}

export interface AuthenticatedUser {
  id: string;
  email: string;
  name: string;
  role: Role;
  departmentId?: string | null;
  isManager?: boolean;
  tokenVersion?: number;
}

/**
 * Generate Access Token (JWT) and Refresh Token pair, saving Refresh Token to DB.
 */
export async function generateTokenPair(
  user: { id: string; email: string; role: Role; tokenVersion?: number },
  ipAddress?: string,
  userAgent?: string
) {
  const payload: JwtPayload = {
    email: user.email,
    sub: user.id,
    role: user.role,
    tokenVersion: user.tokenVersion ?? 0,
  };

  const accessToken = jwt.sign(payload, JWT_SECRET, { expiresIn: '7d' });

  const refreshTokenPlain = randomBytes(32).toString('hex');
  const refreshTokenHash = hashRefreshToken(refreshTokenPlain);
  const expiresAt = new Date(Date.now() + REFRESH_TOKEN_TTL_MS);

  const stored = await prisma.refreshToken.create({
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

/**
 * Verify access token and get authenticated user details.
 */
export async function getAuthUser(req: Request): Promise<AuthenticatedUser | null> {
  const authHeader = req.headers.get('authorization');
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return null;
  }

  const token = authHeader.substring(7);
  try {
    const payload = jwt.verify(token, JWT_SECRET) as JwtPayload;

    const user = await prisma.user.findUnique({
      where: { id: payload.sub },
      select: {
        id: true,
        email: true,
        name: true,
        role: true,
        departmentId: true,
        isManager: true,
        tokenVersion: true,
      },
    });

    if (!user) return null;

    // Verify tokenVersion hasn't been bumped
    if (user.tokenVersion !== (payload.tokenVersion ?? 0)) {
      return null;
    }

    return user;
  } catch {
    return null;
  }
}

/**
 * Extract client IP address from Request headers
 */
export function getClientIp(req: Request): string {
  const forwarded = req.headers.get('x-forwarded-for');
  if (forwarded) {
    return forwarded.split(',')[0].trim();
  }
  return 'unknown';
}
