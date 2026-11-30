import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getAuthUser } from '@/lib/auth';
import { CreateCommentSchema } from '@/shared';
import {
  canViewInternalIssueData,
  canViewIssue,
  getIssueExecuteForbiddenMessage,
} from '@/features/issues/utils/issue-permissions';
import {
  canViewParticipantEmails,
  omitEmail,
} from '@/features/issues/utils/issue-privacy';
import { notifyIssueCommentStakeholders } from '@/features/issues/services/comment-collaboration.service';
import { setIssueTypingStatus } from '@/features/issues/utils/typing-store';
import { ZodError } from 'zod';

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
    include: { helpers: { select: { userId: true } } },
  });
  if (!issue) {
    return NextResponse.json({ message: `Issue with ID ${issueId} not found` }, { status: 404 });
  }

  if (!canViewIssue(user, issue)) {
    return NextResponse.json({ message: 'You do not have access to this issue.' }, { status: 403 });
  }

  const canViewInternal = canViewInternalIssueData(user, issue);
  const includeEmails = canViewParticipantEmails(user);

  const comments = await prisma.comment.findMany({
    where: {
      issueId,
      ...(!canViewInternal ? { isInternal: false } : {}),
    },
    include: {
      author: {
        select: {
          id: true,
          name: true,
          ...(includeEmails ? { email: true } : {}),
          role: true,
        },
      },
    },
    orderBy: { createdAt: 'asc' },
  });

  return NextResponse.json(
    includeEmails
      ? comments
      : comments.map((c) => ({ ...c, author: omitEmail(c.author, false) }))
  );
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
    include: {
      author: { select: { id: true, name: true, email: true, role: true } },
      assignedStaff: { select: { id: true, name: true, email: true, role: true } },
      helpers: {
        select: {
          userId: true,
          user: { select: { id: true, name: true, email: true, role: true } },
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

  try {
    const body = await req.json();
    const validated = CreateCommentSchema.parse(body);

    const isInternal =
      (user.role === 'STAFF' || user.role === 'ADMIN') &&
      validated.isInternal === true;

    if (isInternal && !canViewInternalIssueData(user, issue)) {
      return NextResponse.json({ message: getIssueExecuteForbiddenMessage(user) }, { status: 403 });
    }

    const includeEmails = canViewParticipantEmails(user);
    const comment = await prisma.comment.create({
      data: {
        issueId,
        authorId: user.id,
        content: validated.content,
        isInternal,
        imageUrl: validated.imageUrl ?? undefined,
      },
      include: {
        author: {
          select: {
            id: true,
            name: true,
            ...(includeEmails ? { email: true } : {}),
            role: true,
          },
        },
      },
    });

    setIssueTypingStatus(issueId, user, { isTyping: false });

    await notifyIssueCommentStakeholders({
      issue,
      commentContent: validated.content,
      isInternal,
      actor: { id: user.id, name: user.name, role: user.role },
    }).catch((err) => {
      console.warn('Comment stakeholder notification dispatch failed:', err);
    });

    return NextResponse.json(
      includeEmails ? comment : { ...comment, author: omitEmail(comment.author, false) },
      { status: 201 }
    );
  } catch (error) {
    if (error instanceof ZodError) {
      return NextResponse.json({ message: 'Validation failed', errors: error.errors }, { status: 400 });
    }
    if (error instanceof Error) {
      return NextResponse.json({ message: 'Failed to create comment' }, { status: 500 });
    }
    return NextResponse.json({ message: 'Failed to create comment' }, { status: 500 });
  }
}
