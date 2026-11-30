import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getAuthUser } from '@/lib/auth';
import {
  CLAIMABLE_POOL_STATUSES,
  canClaimIssue,
} from '@/features/issues/utils/issue-permissions';
import { issueInclude } from '@/features/issues/services/issue.service';
import { createNotification } from '@/features/notifications/services/notification.service';

export async function POST(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const user = await getAuthUser(req);
  if (!user) {
    return NextResponse.json({ message: 'Unauthorized' }, { status: 401 });
  }

  if (user.role !== 'STAFF' || user.isManager) {
    return NextResponse.json(
      { message: 'Only department technicians can claim tickets from the open pool.' },
      { status: 403 }
    );
  }

  try {
    const { id } = await params;

    const existing = await prisma.issue.findUnique({
      where: { id },
      select: {
        id: true,
        title: true,
        authorId: true,
        assignedDepartmentId: true,
        assignedStaffId: true,
        status: true,
        priority: true,
      },
    });

    if (!existing) {
      return NextResponse.json({ message: `Issue with ID ${id} not found` }, { status: 404 });
    }

    if (existing.assignedStaffId) {
      return NextResponse.json(
        { message: 'This ticket has already been assigned or claimed.' },
        { status: 409 }
      );
    }

    if (!canClaimIssue(user, existing)) {
      return NextResponse.json(
        {
          message:
            'Only unassigned Low or Medium priority tickets in your department can be self-claimed.',
        },
        { status: 403 }
      );
    }

    const claimed = await prisma.issue.updateMany({
      where: {
        id,
        assignedStaffId: null,
        assignedDepartmentId: user.departmentId,
        status: { in: [...CLAIMABLE_POOL_STATUSES] },
      },
      data: {
        assignedStaffId: user.id,
        status: 'ASSIGNED',
      },
    });

    if (claimed.count === 0) {
      return NextResponse.json(
        { message: 'This ticket has already been claimed by another technician.' },
        { status: 409 }
      );
    }

    // Remove the claiming technician from helpers if they happened to be listed there.
    await prisma.issueHelper.deleteMany({
      where: { issueId: id, userId: user.id },
    });

    const updatedIssue = await prisma.issue.findUnique({
      where: { id },
      include: issueInclude,
    });

    if (existing.authorId) {
      await createNotification(
        existing.authorId,
        `Your report "${existing.title}" has been picked up by ${user.name}.`,
        id
      ).catch((err) => console.warn('Claim notification skipped:', err));
    }

    return NextResponse.json(updatedIssue);
  } catch (error) {
    console.error('Claim issue error:', error);
    return NextResponse.json({ message: 'Failed to claim ticket' }, { status: 500 });
  }
}
