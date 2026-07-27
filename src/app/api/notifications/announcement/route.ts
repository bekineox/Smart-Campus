import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getAuthUser } from '@/lib/auth';

export async function POST(req: Request) {
  const user = await getAuthUser(req);
  if (!user || user.role !== 'ADMIN') {
    return NextResponse.json({ message: 'Forbidden' }, { status: 403 });
  }

  try {
    const body = await req.json();
    if (!body.message) {
      return NextResponse.json({ message: 'Announcement message is required' }, { status: 400 });
    }

    const users = await prisma.user.findMany({ select: { id: true } });
    const notifications = users.map((u) => ({
      userId: u.id,
      message: body.message,
    }));

    const result = await prisma.notification.createMany({
      data: notifications,
    });

    return NextResponse.json(result, { status: 201 });
  } catch (error: any) {
    return NextResponse.json({ message: error.message || 'Failed to create announcement' }, { status: 500 });
  }
}
