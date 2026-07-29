import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getAuthUser } from '@/lib/auth';
import { canViewIssue } from '@/lib/issue-permissions';

export async function GET(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const user = await getAuthUser(req);
  if (!user) {
    return NextResponse.json({ message: 'Unauthorized' }, { status: 401 });
  }

  const { id } = await params;

  const issue = await prisma.issue.findUnique({
    where: { id },
    select: {
      authorId: true,
      assignedDepartmentId: true,
      assignedStaffId: true,
      affectedStudentsCount: true,
      supportVotesCount: true,
      impactLevel: true,
      impacts: user.id
        ? { where: { studentId: user.id }, select: { id: true } }
        : false,
    },
  });

  if (!issue) {
    return NextResponse.json({ message: `Issue with ID ${id} not found` }, { status: 404 });
  }
  if (!canViewIssue(user, issue)) {
    return NextResponse.json({ message: 'You do not have access to this issue.' }, { status: 403 });
  }

  const { impacts, ...summary } = issue as any;

  return NextResponse.json({
    ...summary,
    isAffected: user.id ? (impacts?.length ?? 0) > 0 : undefined,
  });
}
