import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { generateTokenPair, getClientIp, hashRefreshToken } from '@/lib/auth';
import { RefreshTokenSchema } from '@/shared';

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const validated = RefreshTokenSchema.parse(body);

    const tokenHash = hashRefreshToken(validated.refreshToken);

    // Indexed lookup for active token
    const matchedToken = await prisma.refreshToken.findFirst({
      where: { tokenHash, revokedAt: null },
      include: { user: true },
    });

    if (matchedToken) {
      if (new Date() > matchedToken.expiresAt) {
        await prisma.refreshToken.update({
          where: { id: matchedToken.id },
          data: { revokedAt: new Date() },
        });
        return NextResponse.json({ message: 'Refresh token expired' }, { status: 401 });
      }

      const user = matchedToken.user;
      if (!user) {
        return NextResponse.json({ message: 'User not found' }, { status: 401 });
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

      return NextResponse.json({
        accessToken: newTokenPair.accessToken,
        refreshToken: newTokenPair.refreshToken,
        user: {
          id: user.id,
          email: user.email,
          name: user.name,
          role: user.role,
        },
      });
    }

    // Reuse detection: check revoked tokens by hash
    const revokedToken = await prisma.refreshToken.findFirst({
      where: { tokenHash, revokedAt: { not: null } },
    });

    if (revokedToken) {
      // Revoke all active tokens for this user
      await prisma.refreshToken.updateMany({
        where: { userId: revokedToken.userId, revokedAt: null },
        data: { revokedAt: new Date() },
      });
      return NextResponse.json({ message: 'Token reuse detected. All sessions revoked.' }, { status: 401 });
    }

    return NextResponse.json({ message: 'Invalid refresh token' }, { status: 401 });
  } catch (error: any) {
    if (error?.name === 'ZodError') {
      return NextResponse.json({ message: 'Validation failed', errors: error.errors }, { status: 400 });
    }
    return NextResponse.json({ message: error.message || 'Internal Server Error' }, { status: 500 });
  }
}
