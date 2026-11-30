import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getAuthUser } from '@/lib/auth';
import {
  canViewInternalIssueData,
  canViewIssue,
} from '@/features/issues/utils/issue-permissions';
import {
  getActiveIssueTypingUsers,
  setIssueTypingStatus,
} from '@/features/issues/utils/typing-store';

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
      status: true,
      priority: true,
      authorId: true,
      assignedDepartmentId: true,
      assignedStaffId: true,
      helpers: { select: { userId: true } },
    },
  });

  if (!issue) {
    return NextResponse.json({ message: `Issue with ID ${issueId} not found` }, { status: 404 });
  }

  if (!canViewIssue(user, issue)) {
    return NextResponse.json({ message: 'You do not have access to this issue.' }, { status: 403 });
  }

  const includeInternal = canViewInternalIssueData(user, issue);
  const typingUsers = getActiveIssueTypingUsers(issueId, user.id, {
    includeInternal,
  });

  return NextResponse.json({ typingUsers });
}

export async function POST(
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
      status: true,
      priority: true,
      authorId: true,
      assignedDepartmentId: true,
      assignedStaffId: true,
      helpers: { select: { userId: true } },
    },
  });

  if (!issue) {
    return NextResponse.json({ message: `Issue with ID ${issueId} not found` }, { status: 404 });
  }

  if (!canViewIssue(user, issue)) {
    return NextResponse.json({ message: 'You do not have access to this issue.' }, { status: 403 });
  }

  const body = await req.json().catch(() => ({}));
  const isTyping = typeof body?.isTyping === 'boolean' ? body.isTyping : true;
  const requestedInternal = body?.isInternal === true;
  const isInternal =
    requestedInternal && canViewInternalIssueData(user, issue);

  setIssueTypingStatus(
    issueId,
    { id: user.id, name: user.name },
    { isTyping, isInternal }
  );

  return NextResponse.json({ ok: true });
}
