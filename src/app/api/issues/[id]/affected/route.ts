import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getAuthUser } from '@/lib/auth';
import { calculateImpactLevel } from '@/features/issues/utils/impact-utils';

async function recalculateAndReturnImpact(issueId: string, userId?: string) {
  const count = await prisma.issueImpact.count({ where: { issueId } });
  const impactLevel = calculateImpactLevel(count);

  const updated = await prisma.issue.update({
    where: { id: issueId },
    data: { affectedStudentsCount: count, impactLevel },
    select: {
      affectedStudentsCount: true,
      supportVotesCount: true,
      impactLevel: true,
    },
  });

  let isAffected: boolean | undefined;
  if (userId) {
    const record = await prisma.issueImpact.findUnique({
      where: { studentId_issueId: { studentId: userId, issueId } },
    });
    isAffected = !!record;
  }

  return { ...updated, isAffected };
}

export async function POST(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const user = await getAuthUser(req);
  if (!user || user.role !== 'STUDENT') {
    return NextResponse.json({ message: 'Forbidden: Student only action' }, { status: 403 });
  }

  const { id: issueId } = await params;

  const issue = await prisma.issue.findUnique({ where: { id: issueId } });
  if (!issue) {
    return NextResponse.json({ message: `Issue with ID ${issueId} not found` }, { status: 404 });
  }

  const existing = await prisma.issueImpact.findUnique({
    where: { studentId_issueId: { studentId: user.id, issueId } },
  });

  if (existing) {
    return NextResponse.json({ message: 'You have already marked yourself as affected by this issue.' }, { status: 400 });
  }

  let building: string | undefined;
  let floor: string | undefined;
  try {
    const body = await req.json();
    building = body.building;
    floor = body.floor;
  } catch {
    // Body optional
  }

  await prisma.issueImpact.create({
    data: {
      issueId,
      studentId: user.id,
      building,
      floor,
    },
  });

  const result = await recalculateAndReturnImpact(issueId, user.id);
  return NextResponse.json(result);
}

export async function DELETE(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const user = await getAuthUser(req);
  if (!user || user.role !== 'STUDENT') {
    return NextResponse.json({ message: 'Forbidden: Student only action' }, { status: 403 });
  }

  const { id: issueId } = await params;

  const existing = await prisma.issueImpact.findUnique({
    where: { studentId_issueId: { studentId: user.id, issueId } },
  });

  if (!existing) {
    return NextResponse.json({ message: 'You have not marked yourself as affected by this issue.' }, { status: 400 });
  }

  await prisma.issueImpact.delete({ where: { id: existing.id } });

  const result = await recalculateAndReturnImpact(issueId, user.id);
  return NextResponse.json(result);
}
