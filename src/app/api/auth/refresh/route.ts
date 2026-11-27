import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import {
  clearAuthCookies,
  generateTokenPair,
  getClientIp,
  getCookieValue,
  hashRefreshToken,
  REFRESH_TOKEN_COOKIE,
  setAuthCookies,
} from '@/lib/auth';
import { isDatabaseConnectionError, serializeAuthUser } from '@/lib/auth-service';
import { RefreshTokenSchema } from '@/shared';

/**
 * Read the refresh token from the HttpOnly cookie, falling back to the
 * JSON body for legacy Bearer-style clients while the UI migrates.
 */
async function readRefreshToken(req: Request): Promise<string | null> {
  const cookieToken = getCookieValue(req, REFRESH_TOKEN_COOKIE);
  if (cookieToken) return cookieToken;

  try {
    const body = await req.json();
    const validated = RefreshTokenSchema.safeParse(body);
    return validated.success ? validated.data.refreshToken : null;
  } catch {
    return null;
  }
}

function unauthorized(message: string, req?: Request) {
  const response = NextResponse.json({ message }, { status: 401 });
  clearAuthCookies(response, req);
  return response;
}

export async function POST(req: Request) {
  try {
    const refreshToken = await readRefreshToken(req);
    if (!refreshToken) {
      return unauthorized('Refresh token is required', req);
    }

    // Refresh tokens are stored as deterministic HMAC-SHA256 digests, so we
    // can look the presented token up directly via the indexed tokenHash
    // column instead of scanning and comparing every active token.
    const tokenHash = hashRefreshToken(refreshToken);

    const tokenRecord = await prisma.refreshToken.findUnique({
      where: { tokenHash },
      include: { user: true },
    });

    if (!tokenRecord) {
      return unauthorized('Invalid refresh token', req);
    }

    if (tokenRecord.revokedAt !== null) {
      // Reuse detection: a token that was already rotated/revoked is being
      // presented again — treat it as compromise and revoke the whole family.
      await prisma.refreshToken.updateMany({
        where: { userId: tokenRecord.userId, revokedAt: null },
        data: { revokedAt: new Date() },
      });
      return unauthorized('Token reuse detected. All sessions revoked.', req);
    }

    const matchedToken = tokenRecord;

    if (new Date() > matchedToken.expiresAt) {
      await prisma.refreshToken.update({
        where: { id: matchedToken.id },
        data: { revokedAt: new Date() },
      });
      return unauthorized('Refresh token expired', req);
    }

    const user = matchedToken.user;
    if (!user) {
      return unauthorized('User not found', req);
    }

    if (user.isActive === false) {
      await prisma.refreshToken.updateMany({
        where: { userId: matchedToken.userId, revokedAt: null },
        data: { revokedAt: new Date() },
      });
      return unauthorized('This account has been suspended.', req);
    }

    const ipAddress = getClientIp(req);
    const userAgent = req.headers.get('user-agent') || undefined;

    const newTokenPair = await generateTokenPair(user, ipAddress, userAgent);

    // Rotate: revoke the presented token and link it to its replacement.
    await prisma.refreshToken.update({
      where: { id: matchedToken.id },
      data: {
        revokedAt: new Date(),
        replacedByTokenId: newTokenPair.refreshTokenId,
      },
    });

    const response = NextResponse.json({
      accessToken: newTokenPair.accessToken,
      refreshToken: newTokenPair.refreshToken,
      user: serializeAuthUser(user),
    });
    setAuthCookies(response, newTokenPair, req);
    return response;
  } catch (error) {
    if (isDatabaseConnectionError(error)) {
      return NextResponse.json(
        { message: 'Database connection unavailable.' },
        { status: 503 }
      );
    }
    return NextResponse.json({ message: 'Internal Server Error' }, { status: 500 });
  }
}
