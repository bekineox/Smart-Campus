import { NextResponse } from 'next/server';
import { ZodError } from 'zod';
import { prisma } from '@/lib/prisma';
import { getAuthUser, getClientIp } from '@/lib/auth';
import { isDatabaseConnectionError, normalizeEmail, parseJsonBody } from '@/lib/auth-service';
import {
  createPasswordResetToken,
  dispatchPasswordResetEmail,
  recordPasswordLifecycleEvent,
} from '@/lib/password-reset';
import { RateLimiter } from '@/lib/rate-limit';
import { ForgotPasswordSchema } from '@/shared';

const forgotPasswordLimiter = new RateLimiter({ maxRequests: 5, windowMs: 60 * 1000 });

const GENERIC_RESPONSE = {
  ok: true,
  message:
    'If an active account matches that email, password reset instructions have been sent.',
};

function resolveRequestOrigin(req: Request): string {
  const configured = process.env.NEXT_PUBLIC_APP_URL?.trim();
  if (configured) return configured.replace(/\/$/, '');

  const forwardedHost = req.headers.get('x-forwarded-host')?.split(',')[0]?.trim();
  const forwardedProto = req.headers.get('x-forwarded-proto')?.split(',')[0]?.trim() || 'https';
  if (forwardedHost) {
    return `${forwardedProto}://${forwardedHost}`;
  }

  try {
    return new URL(req.url).origin;
  } catch {
    return 'http://localhost:3000';
  }
}

export async function POST(req: Request) {
  try {
    const body = await parseJsonBody(req);
    if (!body || typeof body !== 'object') {
      return NextResponse.json({ message: 'Invalid JSON request body' }, { status: 400 });
    }

    const { email } = ForgotPasswordSchema.parse(body);
    const normalizedEmail = normalizeEmail(email);
    const ipAddress = getClientIp(req);

    if (forgotPasswordLimiter.isRateLimited(`${ipAddress}:${normalizedEmail}`)) {
      return NextResponse.json(
        { message: 'Too many password reset requests. Please try again in a minute.' },
        { status: 429 }
      );
    }

    const user = await prisma.user.findFirst({
      where: {
        email: {
          equals: normalizedEmail,
          mode: 'insensitive',
        },
      },
      select: {
        id: true,
        email: true,
        name: true,
        password: true,
        tokenVersion: true,
        isActive: true,
      },
    });

    if (!user || user.isActive === false) {
      return NextResponse.json(GENERIC_RESPONSE);
    }

    const token = createPasswordResetToken(user);
    const resetPath = `/reset-password?token=${encodeURIComponent(token)}`;
    const resetUrl = `${resolveRequestOrigin(req)}${resetPath}`;

    const delivery = await dispatchPasswordResetEmail({
      email: user.email,
      name: user.name,
      resetUrl,
    });

    await recordPasswordLifecycleEvent({
      req,
      userId: user.id,
      action: 'auth.password_reset_requested',
      metadata: { delivery },
    });

    // Only expose a direct reset link back to the caller when they are ALREADY
    // authenticated as that exact user and no outbound email service is configured.
    const authenticatedCaller = await getAuthUser(req).catch(() => null);
    if (delivery === 'local' && authenticatedCaller?.id === user.id) {
      return NextResponse.json({
        ...GENERIC_RESPONSE,
        delivery,
        resetPath,
      });
    }

    return NextResponse.json({
      ...GENERIC_RESPONSE,
      delivery,
    });
  } catch (error) {
    if (error instanceof ZodError) {
      return NextResponse.json(
        { message: error.errors[0]?.message || 'Please enter a valid email address' },
        { status: 400 }
      );
    }
    if (isDatabaseConnectionError(error)) {
      return NextResponse.json(
        { message: 'Database connection unavailable. Please try again later.' },
        { status: 503 }
      );
    }
    console.error('Forgot Password Route Error:', error);
    return NextResponse.json(
      { message: 'Failed to process password reset request.' },
      { status: 500 }
    );
  }
}
