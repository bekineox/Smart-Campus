import { NextResponse } from 'next/server';
import bcrypt from 'bcrypt';
import { prisma } from '@/lib/prisma';
import { generateTokenPair, getClientIp, setAuthCookies } from '@/lib/auth';
import { RegisterSchema } from '@/shared';
import { RateLimiter } from '@/lib/rate-limit';

// Limit to 5 registration attempts per minute per IP
const registerRateLimiter = new RateLimiter({ maxRequests: 5, windowMs: 60 * 1000 });

export async function POST(req: Request) {
  try {
    const ipAddress = getClientIp(req);

    // Apply rate limiting before hitting the database
    if (registerRateLimiter.isRateLimited(ipAddress)) {
      return NextResponse.json({ message: 'Too many registration attempts. Please try again later.' }, { status: 429 });
    }

    const body = await req.json();
    const validated = RegisterSchema.parse(body);

    const existingUser = await prisma.user.findUnique({
      where: { email: validated.email },
    });

    if (existingUser) {
      return NextResponse.json({ message: 'User with this email already exists' }, { status: 400 });
    }

    const hashedPassword = await bcrypt.hash(validated.password, 10);

    const user = await prisma.user.create({
      data: {
        email: validated.email,
        password: hashedPassword,
        name: validated.name,
      },
    });

    const userAgent = req.headers.get('user-agent') || undefined;
    const tokens = await generateTokenPair(user, ipAddress, userAgent);

    const response = NextResponse.json({
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
        role: user.role,
      },
    }, { status: 201 });
    setAuthCookies(response, tokens);
    return response;
  } catch (error) {
    if (error instanceof Error) {
      if (error.name === 'ZodError') {
        return NextResponse.json({ message: 'Validation failed', errors: (error as any).errors }, { status: 400 });
      }
    }
    console.error('Register Route Error:', error);
    return NextResponse.json(
      { message: 'Registration service unavailable. Please check server configuration or try again later.' },
      { status: 500 }
    );
  }
}

