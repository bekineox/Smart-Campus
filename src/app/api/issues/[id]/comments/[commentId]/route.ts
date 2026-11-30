import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getAuthUser } from '@/lib/auth';
import {
  canViewInternalIssueData,
  canViewIssue,
  getIssueExecuteForbiddenMessage,
} from '@/features/issues/utils/issue-permissions';

export async function DELETE(
  req: Request,
  { params }: { params: Promise<{ id: string; commentId: string }> }
) {
  const user = await getAuthUser(req);
  if (!user) {
    return NextResponse.json({ message: 'Unauthorized' }, { status: 401 });
  }

  const { id: issueId, commentId } = await params;

  const issue = await prisma.issue.findUnique({
    where: { id: issueId },
    include: { helpers: { select: { userId: true } } },
  });
  if (!issue) {
    return NextResponse.json({ message: `Issue with ID ${issueId} not found` }, { status: 404 });
  }
  if (!canViewIssue(user, issue)) {
    return NextResponse.json({ message: 'You do not have access to this issue.' }, { status: 403 });
  }

  const comment = await prisma.comment.findUnique({
    where: { id: commentId },
  });

  if (!comment || comment.issueId !== issueId) {
    return NextResponse.json({ message: `Comment with ID ${commentId} not found` }, { status: 404 });
  }

  const isAdmin = user.role === 'ADMIN';
  const isAuthor = comment.authorId === user.id;

  if (!isAdmin && !isAuthor) {
    return NextResponse.json({ message: 'You can only delete your own comments' }, { status: 403 });
  }

  if (comment.isInternal && user.role === 'STAFF' && !canViewInternalIssueData(user, issue)) {
    return NextResponse.json({ message: getIssueExecuteForbiddenMessage(user) }, { status: 403 });
  }

  await prisma.comment.delete({ where: { id: commentId } });

  return NextResponse.json({ message: 'Comment deleted successfully' });
}
