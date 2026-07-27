import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { buildAffectedBreakdown } from '@/lib/impact-utils';

export async function GET(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;

  const issue = await prisma.issue.findUnique({ where: { id } });
  if (!issue) {
    return NextResponse.json({ message: `Issue with ID ${id} not found` }, { status: 404 });
  }

  const impacts = await prisma.issueImpact.findMany({
    where: { issueId: id },
    select: { building: true, floor: true },
  });

  return NextResponse.json(buildAffectedBreakdown(impacts));
}
