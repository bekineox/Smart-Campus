import { NextResponse } from 'next/server';
import bcrypt from 'bcrypt';
import { prisma } from '@/lib/prisma';
import { generateTokenPair, getClientIp } from '@/lib/auth';
import { RefreshTokenSchema } from '@smart-campus/shared';

const REFRESH_TOKEN_BCRYPT_ROUNDS = 8;

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const validated = RefreshTokenSchema.parse(body);

    const tokenHash = await bcrypt.hash(validated.refreshToken, REFRESH_TOKEN_BCRYPT_ROUNDS);

    // In Prisma, we compare token hash or look up all tokens for the user
    // Since bcrypt hashes with salt, we look up stored active refresh tokens for candidate verification
    const activeTokens = await prisma.refreshToken.findMany({
      where: { revokedAt: null },
      include: { user: true },
    });

    let matchedToken = null;
    for (const t of activeTokens) {
      const match = await bcrypt.compare(validated.refreshToken, t.tokenHash);
      if (match) {
        matchedToken = t;
        break;
      }
    }

    if (!matchedToken) {
      // Check if it was revoked (reuse detection)
      const allTokens = await prisma.refreshToken.findMany({
        where: { NOT: { revokedAt: null } },
      });
      for (const t of allTokens) {
        const match = await bcrypt.compare(validated.refreshToken, t.tokenHash);
        if (match) {
          // Revoke all tokens for this user
          await prisma.refreshToken.updateMany({
            where: { userId: t.userId, revokedAt: null },
            data: { revokedAt: new Date() },
          });
          return NextResponse.json({ message: 'Token reuse detected. All sessions revoked.' }, { status: 401 });
        }
      }
      return NextResponse.json({ message: 'Invalid refresh token' }, { status: 401 });
    }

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
  } catch (error: any) {
    if (error?.name === 'ZodError') {
      return NextResponse.json({ message: 'Validation failed', errors: error.errors }, { status: 400 });
    }
    return NextResponse.json({ message: error.message || 'Internal Server Error' }, { status: 500 });
  }
}
