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
import { RegisterSchema } from '@/shared';

// Limit to 8 registration attempts per minute per IP
const registerRateLimiter = new RateLimiter({ maxRequests: 8, windowMs: 60 * 1000 });

export async function POST(req: Request) {
  try {
    const ipAddress = getClientIp(req);

    if (registerRateLimiter.isRateLimited(ipAddress)) {
      return NextResponse.json(
        { message: 'Too many registration attempts. Please try again later.' },
        { status: 429 }
      );
    }

    const body = await parseJsonBody(req);
    if (!body || typeof body !== 'object') {
      return NextResponse.json({ message: 'Invalid JSON request body' }, { status: 400 });
    }

    const validated = RegisterSchema.parse(body);
    const normalizedEmail = normalizeEmail(validated.email);

    const existingUser = await prisma.user.findFirst({
      where: {
        email: {
          equals: normalizedEmail,
          mode: 'insensitive',
        },
      },
    });

    if (existingUser) {
      return NextResponse.json(
        { message: 'User with this email already exists' },
        { status: 400 }
      );
    }

    const hashedPassword = await bcrypt.hash(validated.password, 10);

    const user = await prisma.user.create({
      data: {
        email: normalizedEmail,
        password: hashedPassword,
        name: validated.name.trim(),
      },
    });

    const userAgent = req.headers.get('user-agent') || undefined;
    const tokens = await generateTokenPair(user, ipAddress, userAgent);
    await recordLoginHistorySafely(user.id, ipAddress, userAgent);

    const response = NextResponse.json(
      {
        user: serializeAuthUser(user),
      },
      { status: 201 }
    );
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
      console.error('Register Database Error:', error);
      return NextResponse.json(
        {
          message:
            'Database connection unavailable. Please verify the database is running and reachable, then try again.',
        },
        { status: 503 }
      );
    }
    console.error('Register Route Error:', error);
    return NextResponse.json(
      {
        message:
          'Registration service unavailable. Please check server configuration or try again later.',
      },
      { status: 500 }
    );
  }
}
