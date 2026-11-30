import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getAuthUser } from '@/lib/auth';
import {
  canViewInternalIssueData,
  canViewIssue,
} from '@/features/issues/utils/issue-permissions';
import { getIssueMentionCandidates } from '@/features/issues/services/comment-collaboration.service';

export async function GET(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const user = await getAuthUser(req);
  if (!user) {
    return NextResponse.json({ message: 'Unauthorized' }, { status: 401 });
  }

  const { id: issueId } = await params;

  const issue = await prisma.issue.findUnique({
    where: { id: issueId },
    select: {
      id: true,
      title: true,
      status: true,
      priority: true,
      authorId: true,
      assignedDepartmentId: true,
      assignedStaffId: true,
      author: { select: { id: true, name: true, role: true } },
      assignedStaff: { select: { id: true, name: true, role: true } },
      helpers: {
        select: {
          userId: true,
          user: { select: { id: true, name: true, role: true } },
        },
      },
    },
  });

  if (!issue) {
    return NextResponse.json({ message: `Issue with ID ${issueId} not found` }, { status: 404 });
  }

  if (!canViewIssue(user, issue)) {
    return NextResponse.json({ message: 'You do not have access to this issue.' }, { status: 403 });
  }

  const canViewInternal = canViewInternalIssueData(user, issue);
  const candidates = await getIssueMentionCandidates(issue, user, canViewInternal);

  return NextResponse.json({ candidates });
}
