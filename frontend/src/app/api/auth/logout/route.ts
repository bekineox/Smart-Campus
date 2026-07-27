import { NextResponse } from 'next/server';
import bcrypt from 'bcrypt';
import { prisma } from '@/lib/prisma';
import { LogoutSchema } from '@smart-campus/shared';

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const validated = LogoutSchema.parse(body);

    const activeTokens = await prisma.refreshToken.findMany({
      where: { revokedAt: null },
    });

    for (const t of activeTokens) {
      const match = await bcrypt.compare(validated.refreshToken, t.tokenHash);
      if (match) {
        await prisma.refreshToken.update({
          where: { id: t.id },
          data: { revokedAt: new Date() },
        });
        break;
      }
    }

    return NextResponse.json({ success: true });
  } catch {
    return NextResponse.json({ success: true });
  }
}
