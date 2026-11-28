import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getAuthUser } from '@/lib/auth';

export async function GET(req: Request) {
  const user = await getAuthUser(req);
  if (!user) {
    return NextResponse.json({ message: 'Unauthorized' }, { status: 401 });
  }

  const { searchParams } = new URL(req.url);
  const sinceRaw = searchParams.get('since')?.trim();
  const parsedLimit = Number.parseInt(searchParams.get('limit') || '100', 10);
  const take = Math.min(Math.max(Number.isNaN(parsedLimit) ? 100 : parsedLimit, 1), 200);

  let sinceDate: Date | null = null;
  if (sinceRaw) {
    const parsed = new Date(sinceRaw);
    if (!Number.isNaN(parsed.getTime())) {
      sinceDate = parsed;
    }
  }

  const notifications = await prisma.notification.findMany({
    where: {
      userId: user.id,
      ...(sinceDate ? { createdAt: { gt: sinceDate } } : {}),
    },
    orderBy: { createdAt: sinceDate ? 'asc' : 'desc' },
    take,
  });

  return NextResponse.json(notifications);
}
