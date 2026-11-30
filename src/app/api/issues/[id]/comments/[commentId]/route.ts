import { NextResponse } from 'next/server';
import { ZodError } from 'zod';
import { prisma } from '@/lib/prisma';
import { getAuthUser } from '@/lib/auth';
import { deleteImage, extractCommentImagePublicId } from '@/lib/cloudinary';
import { UpdateCommentSchema } from '@/shared';
import {
  canViewInternalIssueData,
  canViewIssue,
  getIssueExecuteForbiddenMessage,
} from '@/features/issues/utils/issue-permissions';
import {
  canViewParticipantEmails,
  omitEmail,
} from '@/features/issues/utils/issue-privacy';

async function cleanupCommentAttachmentIfPresent(imageUrl?: string | null) {
  const publicId = extractCommentImagePublicId(imageUrl);
  if (publicId) {
    await deleteImage(publicId);
  }
}

export async function PATCH(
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

  if (comment.authorId !== user.id) {
    return NextResponse.json({ message: 'You can only edit your own comments' }, { status: 403 });
  }

  if (comment.isInternal && user.role === 'STAFF' && !canViewInternalIssueData(user, issue)) {
    return NextResponse.json({ message: getIssueExecuteForbiddenMessage(user) }, { status: 403 });
  }

  try {
    const body = await req.json();
    const validated = UpdateCommentSchema.parse(body);

    const nextContent =
      validated.content !== undefined ? validated.content.trim() : comment.content;
    const nextImageUrl =
      validated.imageUrl !== undefined ? validated.imageUrl : comment.imageUrl;

    if (!nextContent && !nextImageUrl) {
      return NextResponse.json(
        { message: 'A comment must have text or an image' },
        { status: 400 }
      );
    }

    const includeEmails = canViewParticipantEmails(user);
    const updated = await prisma.comment.update({
      where: { id: commentId },
      data: {
        content: nextContent,
        imageUrl: nextImageUrl,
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

    if (comment.imageUrl && nextImageUrl !== comment.imageUrl) {
      await cleanupCommentAttachmentIfPresent(comment.imageUrl);
    }

    return NextResponse.json(
      includeEmails ? updated : { ...updated, author: omitEmail(updated.author, false) }
    );
  } catch (error) {
    if (error instanceof ZodError) {
      return NextResponse.json(
        { message: 'Validation failed', errors: error.errors },
        { status: 400 }
      );
    }
    return NextResponse.json({ message: 'Failed to update comment' }, { status: 500 });
  }
}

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
  await cleanupCommentAttachmentIfPresent(comment.imageUrl);

  return NextResponse.json({ message: 'Comment deleted successfully' });
}
