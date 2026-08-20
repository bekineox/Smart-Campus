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

function unauthorized(message: string) {
  const response = NextResponse.json({ message }, { status: 401 });
  clearAuthCookies(response);
  return response;
}

export async function POST(req: Request) {
  try {
    const refreshToken = await readRefreshToken(req);
    if (!refreshToken) {
      return unauthorized('Refresh token is required');
    }

    // Refresh tokens are stored as deterministic HMAC-SHA256 digests, so we
    // can look the presented token up directly via the indexed tokenHash
    // column instead of scanning and comparing every active token.
    const tokenHash = hashRefreshToken(refreshToken);

    const matchedToken = await prisma.refreshToken.findFirst({
      where: { tokenHash, revokedAt: null },
      include: { user: true },
    });

    if (!matchedToken) {
      // Reuse detection: a token that was already rotated/revoked is being
      // presented again — treat it as compromise and revoke the whole family.
      const revokedToken = await prisma.refreshToken.findFirst({
        where: { tokenHash, revokedAt: { not: null } },
      });

      if (revokedToken) {
        await prisma.refreshToken.updateMany({
          where: { userId: revokedToken.userId, revokedAt: null },
          data: { revokedAt: new Date() },
        });
        return unauthorized('Token reuse detected. All sessions revoked.');
      }

      return unauthorized('Invalid refresh token');
    }

    if (new Date() > matchedToken.expiresAt) {
      await prisma.refreshToken.update({
        where: { id: matchedToken.id },
        data: { revokedAt: new Date() },
      });
      return unauthorized('Refresh token expired');
    }

    const user = matchedToken.user;
    if (!user) {
      return unauthorized('User not found');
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
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
        role: user.role,
        departmentId: user.departmentId,
        isManager: user.isManager,
      },
    });
    setAuthCookies(response, newTokenPair);
    return response;
  } catch (error) {
    if (error instanceof Error) {
      return NextResponse.json({ message: error.message || 'Internal Server Error' }, { status: 500 });
    }
    return NextResponse.json({ message: 'Internal Server Error' }, { status: 500 });
  }
}
