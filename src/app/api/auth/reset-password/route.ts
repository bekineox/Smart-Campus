import { NextResponse } from 'next/server';
import bcrypt from 'bcrypt';
import { ZodError } from 'zod';
import { prisma } from '@/lib/prisma';
import { clearAuthCookies, getClientIp } from '@/lib/auth';
import { isDatabaseConnectionError, parseJsonBody } from '@/lib/auth-service';
import {
  recordPasswordLifecycleEvent,
  verifyPasswordResetToken,
} from '@/lib/password-reset';
import { RateLimiter } from '@/lib/rate-limit';
import { ResetPasswordSchema } from '@/shared';

const resetPasswordLimiter = new RateLimiter({ maxRequests: 10, windowMs: 60 * 1000 });

export async function POST(req: Request) {
  try {
    const ipAddress = getClientIp(req);
    if (resetPasswordLimiter.isRateLimited(ipAddress)) {
      return NextResponse.json(
        { message: 'Too many requests. Please try again later.' },
        { status: 429 }
      );
    }

    const body = await parseJsonBody(req);
    if (!body || typeof body !== 'object') {
      return NextResponse.json({ message: 'Invalid JSON request body' }, { status: 400 });
    }

    const { token, newPassword } = ResetPasswordSchema.parse(body);

    const verifiedUser = await verifyPasswordResetToken(token);
    if (!verifiedUser) {
      return NextResponse.json(
        { message: 'Invalid or expired password reset link.' },
        { status: 400 }
      );
    }

    const hashedPassword = await bcrypt.hash(newPassword, 10);

    await prisma.user.update({
      where: { id: verifiedUser.id },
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
      userId: verifiedUser.id,
      action: 'auth.password_reset',
      metadata: { method: 'reset_token' },
    });

    const response = NextResponse.json({
      success: true,
      message: 'Your password has been reset. You can now sign in with your new password.',
    });
    clearAuthCookies(response, req);
    return response;
  } catch (error) {
    if (error instanceof ZodError) {
      return NextResponse.json(
        { message: error.errors[0]?.message || 'Validation failed' },
        { status: 400 }
      );
    }
    if (isDatabaseConnectionError(error)) {
      return NextResponse.json(
        { message: 'Database connection unavailable. Please try again later.' },
        { status: 503 }
      );
    }
    console.error('Reset Password Route Error:', error);
    return NextResponse.json(
      { message: 'Failed to reset password.' },
      { status: 500 }
    );
  }
}
