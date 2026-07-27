import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getAuthUser } from '@/lib/auth';
import { CreateCommentSchema } from '@smart-campus/shared';

export async function GET(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const user = await getAuthUser(req);
  if (!user) {
    return NextResponse.json({ message: 'Unauthorized' }, { status: 401 });
  }

  const { id: issueId } = await params;

  const comments = await prisma.comment.findMany({
    where: {
      issueId,
      ...(user.role !== 'STAFF' && user.role !== 'ADMIN' ? { isInternal: false } : {}),
    },
    include: {
      author: { select: { id: true, name: true, email: true, role: true } },
    },
    orderBy: { createdAt: 'asc' },
  });

  return NextResponse.json(comments);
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

  const issue = await prisma.issue.findUnique({ where: { id: issueId } });
  if (!issue) {
    return NextResponse.json({ message: `Issue with ID ${issueId} not found` }, { status: 404 });
  }

  try {
    const body = await req.json();
    const validated = CreateCommentSchema.parse(body);

    const isInternal =
      (user.role === 'STAFF' || user.role === 'ADMIN') &&
      validated.isInternal === true;

    const comment = await prisma.comment.create({
      data: {
        issueId,
        authorId: user.id,
        content: validated.content,
        isInternal,
        imageUrl: validated.imageUrl ?? undefined,
      },
      include: {
        author: { select: { id: true, name: true, email: true, role: true } },
      },
    });

    return NextResponse.json(comment, { status: 201 });
  } catch (error: any) {
    if (error?.name === 'ZodError') {
      return NextResponse.json({ message: 'Validation failed', errors: error.errors }, { status: 400 });
    }
    return NextResponse.json({ message: error.message || 'Failed to create comment' }, { status: 500 });
  }
}
