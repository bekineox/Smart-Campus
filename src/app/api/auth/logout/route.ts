import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { LogoutSchema } from '@/shared';
import { hashRefreshToken } from '@/lib/auth';

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const validated = LogoutSchema.parse(body);

    const tokenHash = hashRefreshToken(validated.refreshToken);

    const token = await prisma.refreshToken.findFirst({
      where: { tokenHash, revokedAt: null },
    });

    if (token) {
      await prisma.refreshToken.update({
        where: { id: token.id },
        data: { revokedAt: new Date() },
      });
    }

    return NextResponse.json({ success: true });
  } catch {
    return NextResponse.json({ success: true });
  }
}
