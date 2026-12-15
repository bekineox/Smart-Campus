import jwt from 'jsonwebtoken';
import { randomBytes, createHmac } from 'crypto';
import type { NextResponse } from 'next/server';
import { prisma } from './prisma';

type Role = 'STUDENT' | 'ADMIN' | 'STAFF' | 'UNION_PRESIDENT';

const ACCESS_TOKEN_TTL_SECONDS = 15 * 60;
const REFRESH_TOKEN_TTL_SECONDS = 7 * 24 * 60 * 60;
const REFRESH_TOKEN_TTL_MS = REFRESH_TOKEN_TTL_SECONDS * 1000;

export const ACCESS_TOKEN_COOKIE = 'sc_access_token';
export const REFRESH_TOKEN_COOKIE = 'sc_refresh_token';
export const AUTH_PRESENT_COOKIE = 'sc_auth_present';
export const COOKIE_AUTH_TOKEN_MARKER = '__smart_campus_cookie_auth__';

function getJwtSecret(): string {
  if (!process.env.JWT_SECRET) {
    throw new Error('JWT_SECRET must be configured.');
  }
  return process.env.JWT_SECRET;
}

/**
 * Refresh tokens are keyed by a separate HMAC secret so that a JWT secret
 * rotation does not invalidate every active session, and vice versa.
 */
function getRefreshTokenSecret(): string {
  return process.env.REFRESH_TOKEN_SECRET || getJwtSecret();
}

/**
 * Hash a refresh token for storage/lookup.
 *
 * Refresh tokens are already high-entropy random values, so a keyed
 * HMAC-SHA256 digest is sufficient (bcrypt is unnecessary here). Using a
 * deterministic hash lets us look tokens up directly via the indexed
 * `tokenHash` column instead of scanning and comparing every active token.
 */
export function hashRefreshToken(token: string): string {
  return createHmac('sha256', getRefreshTokenSecret()).update(token).digest('hex');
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
 * Generate Access Token (JWT) and Refresh Token pair, saving the HMAC-hashed
 * Refresh Token to DB.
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

  const accessToken = jwt.sign(payload, getJwtSecret(), {
    expiresIn: ACCESS_TOKEN_TTL_SECONDS,
  });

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

export function isHttpsRequest(req?: Request): boolean {
  if (!req) {
    return process.env.FORCE_HTTPS === 'true' || process.env.VERCEL === '1';
  }
  const forwardedProto = req.headers
    .get('x-forwarded-proto')
    ?.split(',')[0]
    ?.trim()
    .toLowerCase();
  if (forwardedProto) {
    return forwardedProto === 'https';
  }
  try {
    return new URL(req.url).protocol === 'https:';
  } catch {
    return false;
  }
}

export function setAuthCookies(
  response: NextResponse,
  tokens: { accessToken: string; refreshToken: string },
  req?: Request,
) {
  const secure = isHttpsRequest(req);

  response.cookies.set(ACCESS_TOKEN_COOKIE, tokens.accessToken, {
    httpOnly: true,
    secure,
    sameSite: 'lax',
    path: '/',
    maxAge: ACCESS_TOKEN_TTL_SECONDS,
  });

  response.cookies.set(REFRESH_TOKEN_COOKIE, tokens.refreshToken, {
    httpOnly: true,
    secure,
    sameSite: 'lax',
    path: '/',
    maxAge: REFRESH_TOKEN_TTL_SECONDS,
  });

  // Non-sensitive marker so client components know an HttpOnly session may exist.
  response.cookies.set(AUTH_PRESENT_COOKIE, '1', {
    httpOnly: false,
    secure,
    sameSite: 'lax',
    path: '/',
    maxAge: REFRESH_TOKEN_TTL_SECONDS,
  });
}

export function clearAuthCookies(response: NextResponse, req?: Request) {
  const secure = isHttpsRequest(req);
  for (const name of [ACCESS_TOKEN_COOKIE, REFRESH_TOKEN_COOKIE, AUTH_PRESENT_COOKIE]) {
    response.cookies.set(name, '', {
      httpOnly: name !== AUTH_PRESENT_COOKIE,
      secure,
      sameSite: 'lax',
      path: '/',
      maxAge: 0,
    });
  }
}

export function getCookieValue(req: Request, name: string): string | null {
  const cookieHeader = req.headers.get('cookie');
  if (!cookieHeader) return null;

  const cookies = cookieHeader.split(';');
  for (const cookie of cookies) {
    const [rawName, ...rawValue] = cookie.trim().split('=');
    if (rawName === name) {
      return decodeURIComponent(rawValue.join('='));
    }
  }
  return null;
}

export async function userFromAccessToken(token: string): Promise<AuthenticatedUser | null> {
  try {
    const payload = jwt.verify(token, getJwtSecret()) as JwtPayload;

    const user = await prisma.user.findUnique({
      where: { id: payload.sub },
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

    if (!user || user.isActive === false) return null;

    if (user.tokenVersion !== (payload.tokenVersion ?? 0)) {
      return null;
    }

    return user;
  } catch {
    return null;
  }
}

/**
 * Verify access token and get authenticated user details.
 * Supports the current HttpOnly cookie session and legacy Bearer tokens while the UI migrates.
 */
export async function getAuthUser(req: Request): Promise<AuthenticatedUser | null> {
  const authHeader = req.headers.get('authorization');
  const bearerToken = authHeader?.startsWith('Bearer ') ? authHeader.substring(7) : null;
  const cookieToken = getCookieValue(req, ACCESS_TOKEN_COOKIE);

  const rawTokens = [bearerToken, cookieToken];
  const validTokens: string[] = [];

  for (const token of rawTokens) {
    if (token && token !== COOKIE_AUTH_TOKEN_MARKER && token !== 'null' && token !== 'undefined') {
      // Avoid duplicate checks if bearer and cookie tokens are identical
      if (!validTokens.includes(token)) {
        validTokens.push(token);
      }
    }
  }

  if (validTokens.length === 0) {
    return null;
  }

  // Sequentially lookup users and return early on the first valid user
  // to avoid N+1 redundant database queries
  for (const token of validTokens) {
    const user = await userFromAccessToken(token);
    if (user) return user;
  }

  return null;
}

/**
 * Extract client IP address from Request headers securely.
 */
export function getClientIp(req: Request): string {
  // If the request object is a NextRequest (or similar) that exposes the client IP natively, use it.
  if ('ip' in req && typeof req.ip === 'string') {
    return req.ip;
  }

  // Pick the right-most IP to prevent spoofing. The load balancer / reverse proxy
  // appends the real client IP to the end of the list.
  const forwarded = req.headers.get('x-forwarded-for');
  if (forwarded) {
    const ips = forwarded.split(',').map(ip => ip.trim()).filter(Boolean);
    if (ips.length > 0) {
      return ips[ips.length - 1];
    }
  }

  // Fallback to X-Real-IP
  const realIp = req.headers.get('x-real-ip');
  if (realIp) {
    return realIp.trim();
  }

  return 'unknown';
}
