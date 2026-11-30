import { NextResponse } from 'next/server';
import { OAuth2Client } from 'google-auth-library';
import bcrypt from 'bcrypt';
import { randomBytes } from 'crypto';
import { prisma } from '@/lib/prisma';
import { generateTokenPair, getClientIp, setAuthCookies } from '@/lib/auth';
import { isDatabaseConnectionError, normalizeEmail, serializeAuthUser } from '@/lib/auth-service';
import {
  hasUserConfiguredPassword,
  recordPasswordLifecycleEvent,
} from '@/lib/password-reset';
import { RateLimiter } from '@/lib/rate-limit';

const googleRateLimiter = new RateLimiter({ maxRequests: 5, windowMs: 60 * 1000 });

function getGoogleClientId(): string | undefined {
  const raw = process.env.GOOGLE_CLIENT_ID || process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID;
  const trimmed = raw?.trim();
  if (!trimmed || trimmed === 'dummy_client_id') {
    return undefined;
  }
  return trimmed;
}

export async function POST(req: Request) {
  try {
    const ipAddress = getClientIp(req);

    if (googleRateLimiter.isRateLimited(ipAddress)) {
      return NextResponse.json(
        { message: 'Too many login attempts. Please try again later.' },
        { status: 429 }
      );
    }

    const clientId = getGoogleClientId();
    if (!clientId) {
      return NextResponse.json(
        { message: 'Google authentication is not configured on the server.' },
        { status: 503 }
      );
    }

    const body = await req.json().catch(() => null);
    const token = typeof body?.token === 'string' ? body.token.trim() : '';

    if (!token) {
      return NextResponse.json({ message: 'Token is required' }, { status: 400 });
    }

    let payload;
    try {
      const client = new OAuth2Client(clientId);
      const ticket = await client.verifyIdToken({
        idToken: token,
        audience: clientId,
      });
      payload = ticket.getPayload();
    } catch {
      return NextResponse.json({ message: 'Invalid or expired Google token' }, { status: 401 });
    }

    if (!payload || !payload.email) {
      return NextResponse.json({ message: 'Invalid Google token' }, { status: 401 });
    }

    if (!payload.email_verified) {
      return NextResponse.json(
        { message: 'Google account email is not verified' },
        { status: 401 }
      );
    }

    const email = normalizeEmail(payload.email);
    const name = payload.name || email.split('@')[0];

    let user = await prisma.user.findUnique({
      where: { email },
      include: { department: true },
    });

    let createdNewAccount = false;
    if (!user) {
      // Create user with a strong random password since they authenticate via OAuth
      const randomPassword = randomBytes(16).toString('hex');
      const hashedPassword = await bcrypt.hash(randomPassword, 10);

      user = await prisma.user.create({
        data: {
          email,
          name,
          password: hashedPassword,
          role: 'STUDENT',
        },
        include: { department: true },
      });
      createdNewAccount = true;
      await recordPasswordLifecycleEvent({
        req,
        userId: user.id,
        action: 'auth.google.account_created',
        metadata: { authProvider: 'google' },
      });
    } else if (user.isActive === false) {
      return NextResponse.json(
        { message: 'This account has been suspended. Please contact a campus administrator.' },
        { status: 403 }
      );
    }

    const userAgent = req.headers.get('user-agent') || undefined;

    try {
      await prisma.loginHistory.create({
        data: {
          userId: user.id,
          ipAddress: ipAddress || 'unknown',
          userAgent: userAgent || null,
        },
      });
    } catch (historyError) {
      console.warn('Google login history write skipped:', historyError);
    }

    const tokens = await generateTokenPair(user, ipAddress, userAgent);
    const hasPassword = createdNewAccount
      ? false
      : await hasUserConfiguredPassword(user.id);

    const response = NextResponse.json({
      user: {
        ...serializeAuthUser(user),
        hasPassword,
      },
    });

    setAuthCookies(response, tokens, req);
    return response;
  } catch (error) {
    if (isDatabaseConnectionError(error)) {
      console.error('Google Auth Database Error:', error);
      return NextResponse.json(
        {
          message:
            'Database connection unavailable. Please verify the database is running and reachable, then try again.',
        },
        { status: 503 }
      );
    }
    console.error('Google Auth Route Error:', error);
    return NextResponse.json(
      { message: 'Authentication service unavailable. Please check server configuration or try again later.' },
      { status: 500 }
    );
  }
}
