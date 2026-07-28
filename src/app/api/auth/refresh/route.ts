import { NextResponse } from 'next/server';
import bcrypt from 'bcrypt';
import { prisma } from '@/lib/prisma';
import {
  clearAuthCookies,
  generateTokenPair,
  getClientIp,
  getCookieValue,
  REFRESH_TOKEN_COOKIE,
  setAuthCookies,
} from '@/lib/auth';
import { RefreshTokenSchema } from '@/shared';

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

export async function POST(req: Request) {
  try {
    const refreshToken = await readRefreshToken(req);
    if (!refreshToken) {
      const response = NextResponse.json({ message: 'Refresh token is required' }, { status: 401 });
      clearAuthCookies(response);
      return response;
    }

    const activeTokens = await prisma.refreshToken.findMany({
      where: { revokedAt: null },
      include: { user: true },
    });

    let matchedToken: any = null;
    for (const t of activeTokens) {
      const match = await bcrypt.compare(refreshToken, t.tokenHash);
      if (match) {
        matchedToken = t;
        break;
      }
    }

    if (!matchedToken) {
      const allRevokedTokens = await prisma.refreshToken.findMany({
        where: { NOT: { revokedAt: null } },
      });
      for (const t of allRevokedTokens) {
        const match = await bcrypt.compare(refreshToken, t.tokenHash);
        if (match) {
          await prisma.refreshToken.updateMany({
            where: { userId: t.userId, revokedAt: null },
            data: { revokedAt: new Date() },
          });
          const response = NextResponse.json({ message: 'Token reuse detected. All sessions revoked.' }, { status: 401 });
          clearAuthCookies(response);
          return response;
        }
      }
      const response = NextResponse.json({ message: 'Invalid refresh token' }, { status: 401 });
      clearAuthCookies(response);
      return response;
    }

    if (new Date() > matchedToken.expiresAt) {
      await prisma.refreshToken.update({
        where: { id: matchedToken.id },
        data: { revokedAt: new Date() },
      });
      const response = NextResponse.json({ message: 'Refresh token expired' }, { status: 401 });
      clearAuthCookies(response);
      return response;
    }

    const user = matchedToken.user;
    if (!user) {
      const response = NextResponse.json({ message: 'User not found' }, { status: 401 });
      clearAuthCookies(response);
      return response;
    }

    const ipAddress = getClientIp(req);
    const userAgent = req.headers.get('user-agent') || undefined;

    const newTokenPair = await generateTokenPair(user, ipAddress, userAgent);

    await prisma.refreshToken.update({
      where: { id: matchedToken.id },
      data: {
        revokedAt: new Date(),
        replacedByTokenId: newTokenPair.refreshTokenId,
      },
    });

    const response = NextResponse.json({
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
  } catch (error: any) {
    return NextResponse.json({ message: error.message || 'Internal Server Error' }, { status: 500 });
  }
}
