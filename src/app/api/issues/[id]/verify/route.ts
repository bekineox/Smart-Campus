import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getAuthUser } from '@/lib/auth';
import { createAuditLog } from '@/lib/audit';
import { createNotification } from '@/features/notifications/services/notification.service';

export async function POST(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const user = await getAuthUser(req);
  if (!user || user.role !== 'STUDENT') {
    return NextResponse.json({ message: 'Forbidden: Student only action' }, { status: 403 });
  }

  const { id } = await params;

  const issue = await prisma.issue.findUnique({
    where: { id },
    include: { author: true },
  });

  if (!issue) {
    return NextResponse.json({ message: `Issue with ID ${id} not found` }, { status: 404 });
  }

  if (issue.authorId !== user.id) {
    return NextResponse.json({ message: 'Only the original reporter can verify resolution.' }, { status: 403 });
  }

  if (issue.status !== 'VERIFICATION') {
    return NextResponse.json({ message: 'Issue is not in VERIFICATION state.' }, { status: 400 });
  }

  try {
    const body = await req.json();
    const { resolved, reason, rating, feedback } = body;

    if (resolved) {
      const updated = await prisma.issue.update({
        where: { id },
        data: {
          status: 'RESOLVED',
          rating: rating !== undefined ? rating : undefined,
          resolutionFeedback: feedback !== undefined ? feedback : undefined,
        },
      });
      await createAuditLog({
        req,
        actor: user,
        action: 'student.issue.verification_approved',
        targetType: 'Issue',
        targetId: id,
        metadata: {
          title: issue.title,
          rating: rating ?? null,
          assignedStaffId: issue.assignedStaffId,
          assignedDepartmentId: issue.assignedDepartmentId,
        },
      });
      await createNotification(updated.authorId, 'Your report has been resolved.', id);
      return NextResponse.json(updated);
    }

    const updatedDescription = reason
      ? `${issue.description}\n\n❌ Verification Failed: ${reason}`
      : issue.description;

    const updated = await prisma.issue.update({
      where: { id },
      data: { status: 'IN_PROGRESS', description: updatedDescription },
    });

    await createAuditLog({
      req,
      actor: user,
      action: 'student.issue.verification_disputed',
      targetType: 'Issue',
      targetId: id,
      metadata: {
        title: issue.title,
        reason: reason ?? null,
        assignedStaffId: issue.assignedStaffId,
        assignedDepartmentId: issue.assignedDepartmentId,
      },
    });

    await createNotification(updated.authorId, 'Your report is now in progress.', id);
    return NextResponse.json(updated);
  } catch (error) {
    if (error instanceof Error) {
      return NextResponse.json({ message: 'Failed to verify issue' }, { status: 500 });
    }
    return NextResponse.json({ message: 'Failed to verify issue' }, { status: 500 });
  }
}
