import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getAuthUser } from '@/lib/auth';

export async function DELETE(
  req: Request,
  { params }: { params: Promise<{ id: string; commentId: string }> }
) {
  const user = await getAuthUser(req);
  if (!user) {
    return NextResponse.json({ message: 'Unauthorized' }, { status: 401 });
  }

  const { commentId } = await params;

  const comment = await prisma.comment.findUnique({
    where: { id: commentId },
  });

  if (!comment) {
    return NextResponse.json({ message: `Comment with ID ${commentId} not found` }, { status: 404 });
  }

  const isAdmin = user.role === 'ADMIN';
  const isAuthor = comment.authorId === user.id;

  if (!isAdmin && !isAuthor) {
    return NextResponse.json({ message: 'You can only delete your own comments' }, { status: 403 });
  }

  await prisma.comment.delete({ where: { id: commentId } });

  return NextResponse.json({ message: 'Comment deleted successfully' });
}
