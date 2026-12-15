import { Injectable } from '@nestjs/common';
import { calculateImpactLevel } from '@smart-campus/shared';
import { PrismaService } from '../../prisma/prisma.service';

@Injectable()
export class IssueImpactService {
  constructor(private readonly prisma: PrismaService) {}

  async recalculateIssueImpact(issueId: string, userId?: string) {
    const count = await this.prisma.issueImpact.count({ where: { issueId } });
    const impactLevel = calculateImpactLevel(count);

    const updated = await this.prisma.issue.update({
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
      const record = await this.prisma.issueImpact.findUnique({
        where: { studentId_issueId: { studentId: userId, issueId } },
      });
      isAffected = !!record;
    }

    return { ...updated, isAffected };
  }

  async ensureStudentIssueImpact(
    issueId: string,
    studentId: string,
    location?: { building?: string; floor?: string },
  ) {
    const existing = await this.prisma.issueImpact.findUnique({
      where: { studentId_issueId: { studentId, issueId } },
    });

    if (existing) {
      const impact = await this.recalculateIssueImpact(issueId, studentId);
      return { affectedStatus: 'already_affected' as const, ...impact };
    }

    await this.prisma.issueImpact.create({
      data: {
        issueId,
        studentId,
        building: location?.building,
        floor: location?.floor,
      },
    });

    const impact = await this.recalculateIssueImpact(issueId, studentId);
    return { affectedStatus: 'added' as const, ...impact };
  }
}
