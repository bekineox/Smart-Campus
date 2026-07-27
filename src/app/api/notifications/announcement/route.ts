import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getAuthUser } from '@/lib/auth';
import { createNotification } from '@/lib/notifications';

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
    const result = await Promise.all(
      users.map((u) => createNotification(u.id, body.message))
    );

    return NextResponse.json({ count: result.length }, { status: 201 });
  } catch (error: any) {
    return NextResponse.json({ message: error.message || 'Failed to create announcement' }, { status: 500 });
  }
}
