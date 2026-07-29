import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getAuthUser } from '@/lib/auth';

export async function POST(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const user = await getAuthUser(req);
  if (!user) {
    return NextResponse.json({ message: 'Unauthorized' }, { status: 401 });
  }
  if (user.role !== 'STUDENT') {
    return NextResponse.json({ message: 'Only students can support issues.' }, { status: 403 });
  }

  const { id: issueId } = await params;

  const issue = await prisma.issue.findUnique({ where: { id: issueId } });
  if (!issue) {
    return NextResponse.json({ message: `Issue with ID ${issueId} not found` }, { status: 404 });
  }

  const existingUpvote = await prisma.upvote.findUnique({
    where: { userId_issueId: { userId: user.id, issueId } },
  });

  if (existingUpvote) {
    await prisma.$transaction([
      prisma.upvote.delete({ where: { id: existingUpvote.id } }),
      prisma.issue.update({
        where: { id: issueId },
        data: { supportVotesCount: { decrement: 1 } },
      }),
    ]);
    return NextResponse.json({ message: 'Upvote removed', status: 'removed' });
  }

  await prisma.$transaction([
    prisma.upvote.create({ data: { userId: user.id, issueId } }),
    prisma.issue.update({
      where: { id: issueId },
      data: { supportVotesCount: { increment: 1 } },
    }),
  ]);

  return NextResponse.json({ message: 'Upvote added', status: 'added' });
}
