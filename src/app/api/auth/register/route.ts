import { NextResponse } from 'next/server';
import bcrypt from 'bcrypt';
import { prisma } from '@/lib/prisma';
import { generateTokenPair, getClientIp, setAuthCookies } from '@/lib/auth';
import { RegisterSchema } from '@/shared';

export async function POST(req: Request) {
  try {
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

    const ipAddress = getClientIp(req);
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

