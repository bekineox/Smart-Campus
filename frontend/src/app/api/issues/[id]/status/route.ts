import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getAuthUser } from '@/lib/auth';
import { createNotification } from '@/lib/notifications';

export async function PATCH(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const user = await getAuthUser(req);
  if (!user || (user.role !== 'STAFF' && user.role !== 'ADMIN')) {
    return NextResponse.json({ message: 'Forbidden' }, { status: 403 });
  }

  const { id } = await params;

  try {
    const body = await req.json();
    const newStatus = body.status;

    const issue = await prisma.issue.findUnique({ where: { id } });
    if (!issue) {
      return NextResponse.json({ message: `Issue with ID ${id} not found` }, { status: 404 });
    }

    if (newStatus === 'VERIFICATION' && !issue.afterImageUrl) {
      return NextResponse.json({ message: 'An after photo is required before marking issue for verification.' }, { status: 400 });
    }

    const updateData: any = { status: newStatus };

    // Auto-assign if unassigned issue is moved to IN_PROGRESS by staff
    if (!user.isManager && user.role !== 'ADMIN' && issue.assignedStaffId === null && newStatus === 'IN_PROGRESS') {
      updateData.assignedStaffId = user.id;
    }

    const updated = await prisma.issue.update({
      where: { id },
      data: updateData,
    });

    if (newStatus === 'VERIFICATION') {
      await createNotification(
        issue.authorId,
        'Your report has been marked as fixed. Please verify.',
        id
      );
    } else if (newStatus === 'IN_PROGRESS') {
      await createNotification(
        issue.authorId,
        'Your report is now in progress.',
        id
      );
    }

    return NextResponse.json(updated);
  } catch (error: any) {
    return NextResponse.json({ message: error.message || 'Failed to update status' }, { status: 500 });
  }
}
