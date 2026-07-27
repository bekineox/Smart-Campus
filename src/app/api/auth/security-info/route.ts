import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getAuthUser } from '@/lib/auth';

export async function GET(req: Request) {
  const user = await getAuthUser(req);
  if (!user) {
    return NextResponse.json({ message: 'Unauthorized' }, { status: 401 });
  }

  const userData = await prisma.user.findUnique({
    where: { id: user.id },
    select: {
      twoFactorEnabled: true,
      tokenVersion: true,
      updatedAt: true,
      createdAt: true,
    },
  });

  const loginHistory = await prisma.loginHistory.findMany({
    where: { userId: user.id },
    orderBy: { createdAt: 'desc' },
    take: 5,
  });

  const now = new Date();
  const activeSessions = await prisma.refreshToken.count({
    where: {
      userId: user.id,
      revokedAt: null,
      expiresAt: { gt: now },
    },
  });

  return NextResponse.json({
    twoFactorEnabled: userData?.twoFactorEnabled || false,
    accountCreated: userData?.createdAt,
    lastPasswordChange: userData?.updatedAt,
    activeSessions,
    loginHistory: loginHistory.map((l) => ({
      id: l.id,
      ipAddress: l.ipAddress,
      userAgent: l.userAgent,
      timestamp: l.createdAt,
    })),
  });
}
