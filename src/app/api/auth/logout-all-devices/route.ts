import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { clearAuthCookies, getAuthUser } from '@/lib/auth';

export async function POST(req: Request) {
  const user = await getAuthUser(req);
  if (!user) {
    return NextResponse.json({ message: 'Unauthorized' }, { status: 401 });
  }

  await prisma.user.update({
    where: { id: user.id },
    data: {
      tokenVersion: { increment: 1 },
      refreshTokens: {
        updateMany: {
          where: { revokedAt: null },
          data: { revokedAt: new Date() },
        },
      },
    },
  });

  await prisma.loginHistory.deleteMany({ where: { userId: user.id } });

  const response = NextResponse.json({ success: true });
  clearAuthCookies(response, req);
  return response;
}
