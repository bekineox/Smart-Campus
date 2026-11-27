import { NextResponse } from 'next/server';
import bcrypt from 'bcrypt';
import { ZodError } from 'zod';
import { prisma } from '@/lib/prisma';
import { generateTokenPair, getClientIp, setAuthCookies } from '@/lib/auth';
import {
  isDatabaseConnectionError,
  normalizeEmail,
  parseJsonBody,
  recordLoginHistorySafely,
  serializeAuthUser,
} from '@/lib/auth-service';
import { RateLimiter } from '@/lib/rate-limit';
import { LoginSchema } from '@/shared';

// Limit to 10 login attempts per minute per IP + email pair
const loginRateLimiter = new RateLimiter({ maxRequests: 10, windowMs: 60 * 1000 });

export async function POST(req: Request) {
  try {
    const body = await parseJsonBody(req);
    if (!body || typeof body !== 'object') {
      return NextResponse.json({ message: 'Invalid JSON request body' }, { status: 400 });
    }

    const validated = LoginSchema.parse(body);
    const normalizedEmail = normalizeEmail(validated.email);
    const ipAddress = getClientIp(req);

    // Rate-limit per IP + email so local users behind shared/unknown IPs don't lock each other out
    if (loginRateLimiter.isRateLimited(`${ipAddress}:${normalizedEmail}`)) {
      return NextResponse.json(
        { message: 'Too many login attempts. Please try again in a minute.' },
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
      include: { department: true },
    });

    if (!user || !(await bcrypt.compare(validated.password, user.password))) {
      return NextResponse.json({ message: 'Invalid email or password' }, { status: 401 });
    }

    if (user.isActive === false) {
      return NextResponse.json(
        { message: 'This account has been suspended. Please contact a campus administrator.' },
        { status: 403 }
      );
    }

    const userAgent = req.headers.get('user-agent') || undefined;
    const tokens = await generateTokenPair(user, ipAddress, userAgent);
    await recordLoginHistorySafely(user.id, ipAddress, userAgent);

    const response = NextResponse.json({
      user: serializeAuthUser(user),
    });
    setAuthCookies(response, tokens, req);
    return response;
  } catch (error) {
    if (error instanceof ZodError) {
      return NextResponse.json(
        { message: 'Validation failed', errors: error.errors },
        { status: 400 }
      );
    }
    if (isDatabaseConnectionError(error)) {
      console.error('Login Database Error:', error);
      return NextResponse.json(
        {
          message:
            'Database connection unavailable. Please verify the database is running and reachable, then try again.',
        },
        { status: 503 }
      );
    }
    console.error('Login Route Error:', error);
    return NextResponse.json(
      {
        message:
          'Authentication service unavailable. Please check server configuration or try again later.',
      },
      { status: 500 }
    );
  }
}
