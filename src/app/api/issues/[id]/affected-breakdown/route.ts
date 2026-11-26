import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getAuthUser } from '@/lib/auth';
import { buildAffectedBreakdown } from '@/features/issues/utils/impact-utils';
import { canViewIssue } from '@/features/issues/utils/issue-permissions';

export async function GET(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const user = await getAuthUser(req);
  if (!user) {
    return NextResponse.json({ message: 'Unauthorized' }, { status: 401 });
  }

  const { id } = await params;

  const issue = await prisma.issue.findUnique({ where: { id } });
  if (!issue) {
    return NextResponse.json({ message: `Issue with ID ${id} not found` }, { status: 404 });
  }
  if (!canViewIssue(user, issue)) {
    return NextResponse.json({ message: 'You do not have access to this issue.' }, { status: 403 });
  }

  const impacts = await prisma.issueImpact.findMany({
    where: { issueId: id },
    select: { building: true, floor: true },
  });

  return NextResponse.json(buildAffectedBreakdown(impacts));
}
