import { NextResponse } from 'next/server';
import bcrypt from 'bcrypt';
import { prisma } from '@/lib/prisma';
import { generateTokenPair, getClientIp, setAuthCookies } from '@/lib/auth';
import { LoginSchema } from '@/shared';
import { RateLimiter } from '@/lib/rate-limit';

// Limit to 5 login attempts per minute per IP
const loginRateLimiter = new RateLimiter({ maxRequests: 5, windowMs: 60 * 1000 });

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const validated = LoginSchema.parse(body);

    const ipAddress = getClientIp(req);

    // Apply rate limiting before hitting the database
    if (loginRateLimiter.isRateLimited(ipAddress)) {
      return NextResponse.json({ message: 'Too many login attempts. Please try again later.' }, { status: 429 });
    }

    const user = await prisma.user.findUnique({
      where: { email: validated.email },
      include: { department: true },
    });

    if (!user || !(await bcrypt.compare(validated.password, user.password))) {
      return NextResponse.json({ message: 'Invalid credentials' }, { status: 401 });
    }

    const userAgent = req.headers.get('user-agent') || undefined;

    await prisma.loginHistory.create({
      data: {
        userId: user.id,
        ipAddress: ipAddress || 'unknown',
        userAgent: userAgent || null,
      },
    });

    const tokens = await generateTokenPair(user, ipAddress, userAgent);

    const response = NextResponse.json({
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
        role: user.role,
        departmentId: user.departmentId,
        isManager: user.isManager,
      },
    });
    setAuthCookies(response, tokens);
    return response;
  } catch (error) {
    if (error instanceof Error) {
      if (error.name === 'ZodError') {
        return NextResponse.json({ message: 'Validation failed', errors: (error as any).errors }, { status: 400 });
      }
    }
    console.error('Login Route Error:', error);
    return NextResponse.json(
      { message: 'Authentication service unavailable. Please check server configuration or try again later.' },
      { status: 500 }
    );
  }
}

