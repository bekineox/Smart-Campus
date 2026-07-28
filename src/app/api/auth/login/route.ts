import { NextResponse } from 'next/server';
import bcrypt from 'bcrypt';
import { prisma } from '@/lib/prisma';
import { generateTokenPair, getClientIp } from '@/lib/auth';
import { LoginSchema } from '@/shared';

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const validated = LoginSchema.parse(body);

    const user = await prisma.user.findUnique({
      where: { email: validated.email },
      include: { department: true },
    });

    if (!user || !(await bcrypt.compare(validated.password, user.password))) {
      return NextResponse.json({ message: 'Invalid credentials' }, { status: 401 });
    }

    const ipAddress = getClientIp(req);
    const userAgent = req.headers.get('user-agent') || undefined;

    // Record login history
    await prisma.loginHistory.create({
      data: {
        userId: user.id,
        ipAddress: ipAddress || 'unknown',
        userAgent: userAgent || null,
      },
    });

    const tokens = await generateTokenPair(user, ipAddress, userAgent);

    return NextResponse.json({
      accessToken: tokens.accessToken,
      refreshToken: tokens.refreshToken,
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
        role: user.role,
        departmentId: user.departmentId,
        isManager: user.isManager,
      },
    });
  } catch (error: any) {
    if (error?.name === 'ZodError') {
      return NextResponse.json({ message: 'Validation failed', errors: error.errors }, { status: 400 });
    }
    console.error('Login Route Error:', error);
    return NextResponse.json(
      { message: 'Authentication service unavailable. Please check server configuration or try again later.' },
      { status: 500 }
    );
  }
}

