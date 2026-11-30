import { prisma } from '@/lib/prisma';
import { calculateImpactLevel } from '@/features/issues/utils/impact-utils';

export async function recalculateIssueImpact(issueId: string, userId?: string) {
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

export async function ensureStudentIssueImpact(
  issueId: string,
  studentId: string,
  location?: { building?: string; floor?: string }
) {
  const existing = await prisma.issueImpact.findUnique({
    where: { studentId_issueId: { studentId, issueId } },
  });

  if (existing) {
    const impact = await recalculateIssueImpact(issueId, studentId);
    return { affectedStatus: 'already_affected' as const, ...impact };
  }

  await prisma.issueImpact.create({
    data: {
      issueId,
      studentId,
      building: location?.building,
      floor: location?.floor,
    },
  });

  const impact = await recalculateIssueImpact(issueId, studentId);
  return { affectedStatus: 'added' as const, ...impact };
}
