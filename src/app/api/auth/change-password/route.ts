import { NextResponse } from 'next/server';
import bcrypt from 'bcrypt';
import { prisma } from '@/lib/prisma';
import { clearAuthCookies, getAuthUser, getClientIp } from '@/lib/auth';
import { parseJsonBody } from '@/lib/auth-service';
import {
  hasUserConfiguredPassword,
  recordPasswordLifecycleEvent,
} from '@/lib/password-reset';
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
    const body = (await parseJsonBody(req)) as Record<string, unknown> | null;
    const newPassword = typeof body?.newPassword === 'string' ? body.newPassword : '';
    const currentPassword = typeof body?.currentPassword === 'string' ? body.currentPassword : '';

    if (!newPassword) {
      return NextResponse.json({ message: 'Missing passwords' }, { status: 400 });
    }

    if (newPassword.length < 8) {
      return NextResponse.json(
        { message: 'New password must be at least 8 characters long' },
        { status: 400 }
      );
    }

    const fullUser = await prisma.user.findUnique({ where: { id: user.id } });
    if (!fullUser) {
      return NextResponse.json({ message: 'User not found' }, { status: 404 });
    }

    const userHasPassword = await hasUserConfiguredPassword(user.id);
    if (userHasPassword) {
      if (!currentPassword) {
        return NextResponse.json({ message: 'Missing passwords' }, { status: 400 });
      }
      const isMatch = await bcrypt.compare(currentPassword, fullUser.password);
      if (!isMatch) {
        return NextResponse.json({ message: 'Current password is incorrect' }, { status: 401 });
      }
    }

    const hashedPassword = await bcrypt.hash(newPassword, 10);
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

    await recordPasswordLifecycleEvent({
      req,
      userId: user.id,
      action: userHasPassword ? 'auth.password_changed' : 'auth.password_set',
      metadata: { mode: userHasPassword ? 'change' : 'initial_setup' },
    });

    const response = NextResponse.json({
      success: true,
      mode: userHasPassword ? 'changed' : 'set',
    });
    clearAuthCookies(response, req);
    return response;
  } catch (error) {
    if (error instanceof Error) {
      return NextResponse.json({ message: 'Failed to change password' }, { status: 500 });
    }
    return NextResponse.json({ message: 'Failed to change password' }, { status: 500 });
  }
}
