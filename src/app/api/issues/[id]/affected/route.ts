import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getAuthUser } from '@/lib/auth';
import {
  ensureStudentIssueImpact,
  recalculateIssueImpact,
} from '@/features/issues/services/issue-impact.service';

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

  let building: string | undefined;
  let floor: string | undefined;
  try {
    const body = await req.json();
    building = body.building;
    floor = body.floor;
  } catch {
    // Body optional
  }

  const result = await ensureStudentIssueImpact(issueId, user.id, { building, floor });
  if (result.affectedStatus === 'already_affected') {
    return NextResponse.json(
      { message: 'You have already marked yourself as affected by this issue.' },
      { status: 400 }
    );
  }

  return NextResponse.json({
    affectedStudentsCount: result.affectedStudentsCount,
    supportVotesCount: result.supportVotesCount,
    impactLevel: result.impactLevel,
    isAffected: result.isAffected,
  });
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

  const result = await recalculateIssueImpact(issueId, user.id);
  return NextResponse.json(result);
}
