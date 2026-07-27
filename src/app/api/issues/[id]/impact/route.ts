import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getAuthUser } from '@/lib/auth';

export async function GET(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const user = await getAuthUser(req);
  const { id } = await params;

  const issue = await prisma.issue.findUnique({
    where: { id },
    select: {
      affectedStudentsCount: true,
      supportVotesCount: true,
      impactLevel: true,
      impacts: user?.id
        ? { where: { studentId: user.id }, select: { id: true } }
        : false,
    },
  });

  if (!issue) {
    return NextResponse.json({ message: `Issue with ID ${id} not found` }, { status: 404 });
  }

  const { impacts, ...summary } = issue as any;

  return NextResponse.json({
    ...summary,
    isAffected: user?.id ? (impacts?.length ?? 0) > 0 : undefined,
  });
}
