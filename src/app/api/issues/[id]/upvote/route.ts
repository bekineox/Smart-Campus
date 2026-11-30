import { NextResponse } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/prisma';
import { getAuthUser } from '@/lib/auth';
import { ensureStudentIssueImpact } from '@/features/issues/services/issue-impact.service';

const UpvoteBodySchema = z
  .object({
    mode: z.enum(['toggle', 'ensure']).optional().default('toggle'),
    markAffected: z.boolean().optional().default(false),
    building: z.string().trim().max(120).optional(),
    floor: z.string().trim().max(60).optional(),
  })
  .strict();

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

  let options: z.infer<typeof UpvoteBodySchema> = {
    mode: 'toggle',
    markAffected: false,
  };

  const rawText = await req.text().catch(() => '');
  if (rawText.trim()) {
    let rawJson: unknown;
    try {
      rawJson = JSON.parse(rawText);
    } catch {
      return NextResponse.json({ message: 'Invalid JSON request body' }, { status: 400 });
    }
    const parsed = UpvoteBodySchema.safeParse(rawJson);
    if (!parsed.success) {
      return NextResponse.json(
        { message: 'Validation failed', errors: parsed.error.errors },
        { status: 400 }
      );
    }
    options = parsed.data;
  }

  const { id: issueId } = await params;

  const issue = await prisma.issue.findUnique({ where: { id: issueId } });
  if (!issue) {
    return NextResponse.json({ message: `Issue with ID ${issueId} not found` }, { status: 404 });
  }

  const existingUpvote = await prisma.upvote.findUnique({
    where: { userId_issueId: { userId: user.id, issueId } },
  });

  let upvoteStatus: 'added' | 'removed' | 'already_added';
  let message: string;

  if (existingUpvote && options.mode === 'toggle') {
    await prisma.$transaction([
      prisma.upvote.delete({ where: { id: existingUpvote.id } }),
      prisma.issue.update({
        where: { id: issueId },
        data: { supportVotesCount: { decrement: 1 } },
      }),
    ]);
    upvoteStatus = 'removed';
    message = 'Upvote removed';
  } else if (existingUpvote && options.mode === 'ensure') {
    upvoteStatus = 'already_added';
    message = 'Already supported';
  } else {
    await prisma.$transaction([
      prisma.upvote.create({ data: { userId: user.id, issueId } }),
      prisma.issue.update({
        where: { id: issueId },
        data: { supportVotesCount: { increment: 1 } },
      }),
    ]);
    upvoteStatus = 'added';
    message = 'Upvote added';
  }

  if (options.markAffected && upvoteStatus !== 'removed') {
    const affectedResult = await ensureStudentIssueImpact(issueId, user.id, {
      building: options.building,
      floor: options.floor,
    });
    return NextResponse.json({
      message,
      status: upvoteStatus,
      ...affectedResult,
    });
  }

  return NextResponse.json({ message, status: upvoteStatus });
}
