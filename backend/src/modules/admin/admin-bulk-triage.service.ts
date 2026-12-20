import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import type { Request } from 'express';
import {
  CLEARED_BLOCKER_DATA,
  isBlockerEligibleStatus,
  type AdminBulkTriageDto,
  type AuthenticatedUser,
} from '@smart-campus/shared';
import { getClientIp, getUserAgent } from '../../common/utils/request-meta';
import { PrismaService } from '../../prisma/prisma.service';
import { WorkBlockerService } from '../issues/work-blocker.service';
import { NotificationsService } from '../notifications/notifications.service';

const TERMINAL_STATUSES = new Set(['RESOLVED', 'REJECTED']);

function getBulkStatusMessage(status: string, title: string): string | null {
  switch (status) {
    case 'ASSIGNED':
      return `Your report "${title}" has been assigned.`;
    case 'IN_PROGRESS':
      return `Your report "${title}" is now in progress.`;
    case 'VERIFICATION':
      return `Your report "${title}" has been marked as fixed. Please verify.`;
    case 'RESOLVED':
      return `Your report "${title}" has been resolved.`;
    case 'REJECTED':
      return `Your report "${title}" was closed as rejected.`;
    default:
      return null;
  }
}

@Injectable()
export class AdminBulkTriageService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly notifications: NotificationsService,
    private readonly workBlockerService: WorkBlockerService,
  ) {}

  async bulkTriage(user: AuthenticatedUser, validated: AdminBulkTriageDto, req: Request) {
    const uniqueIds = Array.from(new Set(validated.issueIds));

    let targetDepartment: { id: string; name: string } | null = null;
    if (validated.assignedDepartmentId) {
      const dept = await this.prisma.department.findFirst({
        where: { id: validated.assignedDepartmentId, isOperational: true },
        select: { id: true, name: true },
      });
      if (!dept) {
        throw new BadRequestException('Target department not found or is not operational.');
      }
      targetDepartment = dept;
    }

    const existingIssues = await this.prisma.issue.findMany({
      where: { id: { in: uniqueIds } },
      select: {
        id: true,
        title: true,
        status: true,
        priority: true,
        authorId: true,
        afterImageUrl: true,
        assignedDepartmentId: true,
        assignedStaffId: true,
        activeBlockerReason: true,
      },
    });

    if (existingIssues.length === 0) {
      throw new NotFoundException('No matching issues found.');
    }

    if (validated.status !== undefined) {
      if (validated.status === 'REPORTED' && validated.assignedDepartmentId) {
        throw new BadRequestException('Cannot assign a department while setting status to REPORTED.');
      }

      if (
        validated.status === 'VERIFICATION' &&
        existingIssues.some((issue) => !issue.afterImageUrl)
      ) {
        throw new BadRequestException(
          'All selected tickets must have a completion photo before moving to verification.',
        );
      }

      if (
        validated.status === 'REJECTED' &&
        existingIssues.some(
          (issue) => issue.status === 'RESOLVED' || issue.status === 'VERIFICATION',
        )
      ) {
        throw new BadRequestException('Resolved or verification-stage tickets cannot be rejected.');
      }

      if (
        existingIssues.some(
          (issue) => TERMINAL_STATUSES.has(issue.status) && issue.status !== validated.status,
        )
      ) {
        throw new BadRequestException(
          'Resolved or rejected tickets cannot be reopened via bulk triage.',
        );
      }
    }

    const foundIds = existingIssues.map((issue) => issue.id);
    const reportedIds = existingIssues
      .filter((issue) => issue.status === 'REPORTED')
      .map((issue) => issue.id);
    const nonReportedIds = existingIssues
      .filter((issue) => issue.status !== 'REPORTED')
      .map((issue) => issue.id);
    const assignedOnlyIds = existingIssues
      .filter((issue) => issue.status === 'ASSIGNED')
      .map((issue) => issue.id);

    const reassignedDepartmentIds =
      validated.status === 'REPORTED'
        ? foundIds
        : validated.assignedDepartmentId !== undefined
          ? existingIssues
              .filter((issue) => issue.assignedDepartmentId !== validated.assignedDepartmentId)
              .map((issue) => issue.id)
          : [];

    const statusChangedIssues =
      validated.status !== undefined
        ? existingIssues.filter((issue) => issue.status !== validated.status)
        : [];

    await this.prisma.$transaction(async (tx) => {
      if (reassignedDepartmentIds.length > 0) {
        await tx.issueHelper.deleteMany({
          where: { issueId: { in: reassignedDepartmentIds } },
        });
      }

      if (validated.status !== undefined) {
        const isRevertingToReported = validated.status === 'REPORTED';
        const reassignedSet = new Set(reassignedDepartmentIds);
        const idsToClearStaff = isRevertingToReported ? foundIds : reassignedDepartmentIds;
        const idsKeepingStaff = foundIds.filter((id) => !reassignedSet.has(id));

        const clearedBlockerData = !isBlockerEligibleStatus(validated.status)
          ? CLEARED_BLOCKER_DATA
          : {};

        if (idsToClearStaff.length > 0) {
          await tx.issue.updateMany({
            where: { id: { in: idsToClearStaff } },
            data: {
              assignedDepartmentId: isRevertingToReported ? null : validated.assignedDepartmentId,
              assignedStaffId: null,
              ...(validated.priority !== undefined ? { priority: validated.priority } : {}),
              status: validated.status,
              ...clearedBlockerData,
            },
          });
        }

        if (idsKeepingStaff.length > 0) {
          await tx.issue.updateMany({
            where: { id: { in: idsKeepingStaff } },
            data: {
              ...(validated.assignedDepartmentId !== undefined
                ? { assignedDepartmentId: validated.assignedDepartmentId }
                : {}),
              ...(validated.priority !== undefined ? { priority: validated.priority } : {}),
              status: validated.status,
              ...clearedBlockerData,
            },
          });
        }

        const enteringVerificationIds =
          validated.status === 'VERIFICATION'
            ? statusChangedIssues.map((issue) => issue.id)
            : [];
        const leavingVerificationIds =
          validated.status !== 'VERIFICATION'
            ? statusChangedIssues
                .filter((issue) => issue.status === 'VERIFICATION')
                .map((issue) => issue.id)
            : [];

        if (enteringVerificationIds.length > 0) {
          await tx.issue.updateMany({
            where: { id: { in: enteringVerificationIds } },
            data: { verificationStartedAt: new Date(), verificationRemindedAt: null },
          });
        }
        if (leavingVerificationIds.length > 0) {
          await tx.issue.updateMany({
            where: { id: { in: leavingVerificationIds } },
            data: { verificationStartedAt: null, verificationRemindedAt: null },
          });
        }
      } else if (validated.assignedDepartmentId) {
        const reassignedSet = new Set(reassignedDepartmentIds);
        const nonReportedSameDeptIds = nonReportedIds.filter((id) => !reassignedSet.has(id));
        const nonReportedReassignedIds = nonReportedIds.filter((id) => reassignedSet.has(id));

        if (reportedIds.length > 0) {
          await tx.issue.updateMany({
            where: { id: { in: reportedIds } },
            data: {
              assignedDepartmentId: validated.assignedDepartmentId,
              status: 'ASSIGNED',
              ...(validated.priority !== undefined ? { priority: validated.priority } : {}),
            },
          });
        }
        if (nonReportedReassignedIds.length > 0) {
          await tx.issue.updateMany({
            where: { id: { in: nonReportedReassignedIds } },
            data: {
              assignedDepartmentId: validated.assignedDepartmentId,
              assignedStaffId: null,
              ...(validated.priority !== undefined ? { priority: validated.priority } : {}),
            },
          });
        }
        if (nonReportedSameDeptIds.length > 0) {
          await tx.issue.updateMany({
            where: { id: { in: nonReportedSameDeptIds } },
            data: {
              assignedDepartmentId: validated.assignedDepartmentId,
              ...(validated.priority !== undefined ? { priority: validated.priority } : {}),
            },
          });
        }
      } else if (validated.assignedDepartmentId === null) {
        if (assignedOnlyIds.length > 0) {
          await tx.issue.updateMany({
            where: { id: { in: assignedOnlyIds } },
            data: {
              assignedDepartmentId: null,
              assignedStaffId: null,
              status: 'REPORTED',
              ...(validated.priority !== undefined ? { priority: validated.priority } : {}),
            },
          });
        }
        const remainingIds = foundIds.filter((id) => !assignedOnlyIds.includes(id));
        if (remainingIds.length > 0) {
          await tx.issue.updateMany({
            where: { id: { in: remainingIds } },
            data: {
              assignedDepartmentId: null,
              assignedStaffId: null,
              ...(validated.priority !== undefined ? { priority: validated.priority } : {}),
            },
          });
        }
      } else if (validated.priority !== undefined) {
        await tx.issue.updateMany({
          where: { id: { in: foundIds } },
          data: { priority: validated.priority },
        });
      }

      await tx.auditLog.create({
        data: {
          actorId: user.id,
          action: 'admin.issues.bulk_triage',
          targetType: 'Issue',
          targetId: foundIds.length === 1 ? foundIds[0] : null,
          metadata: JSON.parse(
            JSON.stringify({
              count: foundIds.length,
              issueIds: foundIds,
              departmentName: targetDepartment?.name ?? null,
              after: {
                ...(validated.assignedDepartmentId !== undefined
                  ? { assignedDepartmentId: validated.assignedDepartmentId }
                  : {}),
                ...(validated.priority !== undefined ? { priority: validated.priority } : {}),
                ...(validated.status !== undefined ? { status: validated.status } : {}),
              },
            }),
          ),
          ipAddress: getClientIp(req),
          userAgent: getUserAgent(req),
        },
      });
    });

    if (validated.status !== undefined && statusChangedIssues.length > 0) {
      await Promise.all(
        statusChangedIssues.map(async (issue) => {
          if (issue.activeBlockerReason) {
            await this.workBlockerService
              .clearBlockerOnTerminalTransition(
                issue.id,
                validated.status!,
                issue.title,
                user,
                req,
                true,
              )
              .catch(() => undefined);
          }

          const statusMessage = getBulkStatusMessage(validated.status!, issue.title);
          if (statusMessage && issue.authorId) {
            await this.notifications
              .createNotification(
                issue.authorId,
                statusMessage,
                issue.id,
                validated.status === 'VERIFICATION' ? 'VERIFICATION' : 'ISSUE_STATUS',
              )
              .catch(() => undefined);
          }
        }),
      );
    }

    if (targetDepartment) {
      await this.notifications
        .notifyDepartmentManagers(
          targetDepartment.id,
          `Admin bulk-routed ${foundIds.length} issue(s) to ${targetDepartment.name}.`,
          foundIds.length === 1 ? foundIds[0] : undefined,
        )
        .catch((notifyErr) => {
          console.error('Failed to notify department managers after bulk triage:', notifyErr);
        });
    }

    return {
      updatedCount: foundIds.length,
      updatedIds: foundIds,
      departmentName: targetDepartment?.name ?? null,
    };
  }
}
