import { NextResponse } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/prisma';
import { getAuthUser } from '@/lib/auth';
import { createAuditLog } from '@/lib/audit';
import { notificationEmitter } from '@/lib/events';

const AnnouncementSchema = z.object({
  message: z.string().trim().min(5, 'Announcement message is too short').max(500),
}).strict();

export async function POST(req: Request) {
  const user = await getAuthUser(req);
  if (!user || user.role !== 'ADMIN') {
    return NextResponse.json({ message: 'Forbidden' }, { status: 403 });
  }

  try {
    const body = await req.json();
    const parsed = AnnouncementSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ message: 'Validation failed', errors: parsed.error.errors }, { status: 400 });
    }

    const users: Array<{ id: string }> = await prisma.user.findMany({ select: { id: true } });

    // Performance optimization: Bulk insert notifications instead of N+1 queries
    const result = await prisma.notification.createManyAndReturn({
      data: users.map((recipient) => ({
        userId: recipient.id,
        message: parsed.data.message,
      })),
    });

    // Emit events sequentially to preserve existing behavior without N+1 queries
    for (const notification of result) {
      notificationEmitter.emit('notification:created', notification);
    }

    await createAuditLog({
      req,
      actor: user,
      action: 'admin.announcement.create',
      targetType: 'Announcement',
      metadata: {
        recipients: result.length,
        messagePreview: parsed.data.message.slice(0, 120),
      },
    });

    return NextResponse.json({ count: result.length }, { status: 201 });
  } catch (error) {
    return NextResponse.json(
      { message: error instanceof Error ? error.message : 'Failed to create announcement' },
      { status: 500 }
    );
  }
}
