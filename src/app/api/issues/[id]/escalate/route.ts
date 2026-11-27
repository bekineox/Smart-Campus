import { NextResponse } from 'next/server';
import { ZodError } from 'zod';
import { prisma } from '@/lib/prisma';
import { getAuthUser, getClientIp } from '@/lib/auth';
import { EscalateIssueSchema } from '@/shared';
import { getEscalatedPriority } from '@/features/routing/services/routing.service';
import {
  notifyAdmins,
  notifyDepartmentManagers,
} from '@/features/notifications/services/notification.service';

export async function POST(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const user = await getAuthUser(req);
  if (!user || user.role !== 'ADMIN') {
    return NextResponse.json({ message: 'Forbidden' }, { status: 403 });
  }

  const { id } = await params;

  try {
    const rawBody = await req.json().catch(() => ({}));
    const validated = EscalateIssueSchema.parse(rawBody);

    const existing = await prisma.issue.findUnique({
      where: { id },
      select: {
        id: true,
        title: true,
        status: true,
        priority: true,
        assignedDepartmentId: true,
        assignedDepartment: { select: { name: true } },
        escalationCount: true,
      },
    });

    if (!existing) {
      return NextResponse.json({ message: `Issue with ID ${id} not found` }, { status: 404 });
    }

    if (existing.status === 'RESOLVED' || existing.status === 'REJECTED') {
      return NextResponse.json(
        { message: 'Cannot escalate a closed or resolved issue.' },
        { status: 400 }
      );
    }

    const nextPriority = validated.bumpPriority
      ? getEscalatedPriority(existing.priority)
      : existing.priority;

    const now = new Date();

    const updated = await prisma.$transaction(async (tx) => {
      const issue = await tx.issue.update({
        where: { id },
        data: {
          priority: nextPriority,
          escalatedAt: now,
          escalationCount: { increment: 1 },
        },
        select: {
          id: true,
          title: true,
          status: true,
          priority: true,
          escalatedAt: true,
          escalationCount: true,
          assignedDepartmentId: true,
        },
      });

      await tx.auditLog.create({
        data: {
          actorId: user.id,
          action: 'admin.issue.escalate',
          targetType: 'Issue',
          targetId: id,
          metadata: JSON.parse(
            JSON.stringify({
              title: existing.title,
              note: validated.note ?? 'SLA breach escalation triggered by Admin',
              before: {
                priority: existing.priority,
                escalationCount: existing.escalationCount,
              },
              after: {
                priority: issue.priority,
                escalationCount: issue.escalationCount,
              },
            })
          ),
          ipAddress: getClientIp(req),
          userAgent: req.headers.get('user-agent'),
        },
      });

      return issue;
    });

    const escalationMsg = `SLA Escalation: "${existing.title}" requires immediate attention (Priority: ${updated.priority}).`;

    if (existing.assignedDepartmentId) {
      await notifyDepartmentManagers(existing.assignedDepartmentId, escalationMsg, id).catch(
        (err) => console.warn('Escalation department notification skipped:', err)
      );
    } else {
      await notifyAdmins(escalationMsg, id).catch((err) =>
        console.warn('Escalation admin notification skipped:', err)
      );
    }

    return NextResponse.json(updated);
  } catch (error) {
    if (error instanceof ZodError) {
      return NextResponse.json(
        { message: 'Validation failed', errors: error.errors },
        { status: 400 }
      );
    }
    console.error('Failed to escalate issue:', error);
    return NextResponse.json(
      { message: 'Failed to escalate issue' },
      { status: 500 }
    );
  }
}
