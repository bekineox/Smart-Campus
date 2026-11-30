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
  const filter = searchParams.get('filter')?.trim().toLowerCase() === 'unread' ? 'unread' : 'all';
  const wantsPaginated =
    !sinceRaw &&
    (searchParams.has('page') || searchParams.get('paginated') === 'true');

  if (wantsPaginated) {
    const parsedLimit = Number.parseInt(searchParams.get('limit') || '20', 10);
    const limit = Math.min(Math.max(Number.isNaN(parsedLimit) ? 20 : parsedLimit, 1), 100);
    const parsedPage = Number.parseInt(searchParams.get('page') || '1', 10);
    const page = Math.max(Number.isNaN(parsedPage) ? 1 : parsedPage, 1);
    const skip = (page - 1) * limit;

    const where = {
      userId: user.id,
      ...(filter === 'unread' ? { read: false } : {}),
    };

    const [total, unreadCount, data] = await Promise.all([
      prisma.notification.count({ where }),
      prisma.notification.count({ where: { userId: user.id, read: false } }),
      prisma.notification.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        take: limit,
        skip,
      }),
    ]);

    const totalPages = total > 0 ? Math.ceil(total / limit) : 0;

    return NextResponse.json({
      data,
      meta: {
        total,
        unreadCount,
        page,
        limit,
        totalPages,
      },
    });
  }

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
      ...(filter === 'unread' ? { read: false } : {}),
      ...(sinceDate ? { createdAt: { gt: sinceDate } } : {}),
    },
    orderBy: { createdAt: sinceDate ? 'asc' : 'desc' },
    take,
  });

  return NextResponse.json(notifications);
}

export async function DELETE(req: Request) {
  const user = await getAuthUser(req);
  if (!user) {
    return NextResponse.json({ message: 'Unauthorized' }, { status: 401 });
  }

  const { searchParams } = new URL(req.url);
  const readOnly = searchParams.get('readOnly') !== 'false';

  const result = await prisma.notification.deleteMany({
    where: {
      userId: user.id,
      ...(readOnly ? { read: true } : {}),
    },
  });

  return NextResponse.json({ success: true, deletedCount: result.count });
}
