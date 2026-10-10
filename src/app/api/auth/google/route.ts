import { NextResponse } from 'next/server';
import { OAuth2Client } from 'google-auth-library';
import bcrypt from 'bcrypt';
import { randomBytes } from 'crypto';
import { prisma } from '@/lib/prisma';
import { generateTokenPair, getClientIp, setAuthCookies } from '@/lib/auth';
import { RateLimiter } from '@/lib/rate-limit';

const googleRateLimiter = new RateLimiter({ maxRequests: 5, windowMs: 60 * 1000 });

// Ensure we fall back gracefully if client ID is missing in dev,
// but it will fail verification if not provided.
const clientId = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID || 'dummy_client_id';
const client = new OAuth2Client(clientId);

export async function POST(req: Request) {
  try {
    const ipAddress = getClientIp(req);

    if (googleRateLimiter.isRateLimited(ipAddress)) {
      return NextResponse.json({ message: 'Too many login attempts. Please try again later.' }, { status: 429 });
    }

    const { token } = await req.json();

    if (!token) {
      return NextResponse.json({ message: 'Token is required' }, { status: 400 });
    }

    // Verify the Google token
    const ticket = await client.verifyIdToken({
      idToken: token,
      audience: clientId,
    });

    const payload = ticket.getPayload();
    if (!payload || !payload.email) {
      return NextResponse.json({ message: 'Invalid Google token' }, { status: 400 });
    }

    const email = payload.email;
    const name = payload.name || email.split('@')[0];

    // Find or create the user
    let user = await prisma.user.findUnique({
      where: { email },
      include: { department: true },
    });

    if (!user) {
      // Create user with a strong random password since they use OAuth
      const randomPassword = randomBytes(16).toString('hex');
      const hashedPassword = await bcrypt.hash(randomPassword, 10);

      user = await prisma.user.create({
        data: {
          email,
          name,
          password: hashedPassword,
          role: 'STUDENT', // default role
        },
        include: { department: true },
      });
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
    console.error('Google Auth Route Error:', error);
    return NextResponse.json(
      { message: 'Authentication service unavailable. Please check server configuration or try again later.' },
      { status: 500 }
    );
  }
}
