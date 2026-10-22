import { NextResponse } from 'next/server';
import bcrypt from 'bcrypt';
import { prisma } from '@/lib/prisma';
import { clearAuthCookies, getAuthUser, getClientIp } from '@/lib/auth';
import { RateLimiter } from '@/lib/rate-limit';

const changePasswordRateLimiter = new RateLimiter({ maxRequests: 5, windowMs: 60 * 1000 });

export async function POST(req: Request) {
  const ipAddress = getClientIp(req);
  if (changePasswordRateLimiter.isRateLimited(ipAddress)) {
    return NextResponse.json({ message: 'Too many requests. Please try again later.' }, { status: 429 });
  }

  const user = await getAuthUser(req);
  if (!user) {
    return NextResponse.json({ message: 'Unauthorized' }, { status: 401 });
  }

  try {
    const body = await req.json();
    if (!body.currentPassword || !body.newPassword) {
      return NextResponse.json({ message: 'Missing passwords' }, { status: 400 });
    }

    if (body.newPassword.length < 8) {
      return NextResponse.json(
        { message: 'New password must be at least 8 characters long' },
        { status: 400 }
      );
    }

    const fullUser = await prisma.user.findUnique({ where: { id: user.id } });
    if (!fullUser) {
      return NextResponse.json({ message: 'User not found' }, { status: 404 });
    }

    const isMatch = await bcrypt.compare(body.currentPassword, fullUser.password);
    if (!isMatch) {
      return NextResponse.json({ message: 'Current password is incorrect' }, { status: 401 });
    }

    const hashedPassword = await bcrypt.hash(body.newPassword, 10);
    // Update user password and revoke all refresh tokens for security in a single query
    await prisma.user.update({
      where: { id: user.id },
      data: {
        password: hashedPassword,
        tokenVersion: { increment: 1 },
        refreshTokens: {
          updateMany: {
            where: { revokedAt: null },
            data: { revokedAt: new Date() },
          },
        },
      },
    });

    const response = NextResponse.json({ success: true });
    clearAuthCookies(response);
    return response;
  } catch (error) {
    if (error instanceof Error) {
      return NextResponse.json({ message: 'Failed to change password' }, { status: 500 });
    }
    return NextResponse.json({ message: 'Failed to change password' }, { status: 500 });
  }
}
