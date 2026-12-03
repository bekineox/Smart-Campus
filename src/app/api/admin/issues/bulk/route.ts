import { NextResponse } from 'next/server';
import { ZodError } from 'zod';
import { prisma } from '@/lib/prisma';
import { getAuthUser, getClientIp } from '@/lib/auth';
import { hasPermission } from '@/lib/permissions';
import { AdminBulkTriageSchema } from '@/shared';
import {
  createNotification,
  notifyDepartmentManagers,
} from '@/features/notifications/services/notification.service';
import { clearBlockerOnTerminalTransition } from '@/features/issues/services/work-blocker.service';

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

export async function POST(req: Request) {
  const user = await getAuthUser(req);
  if (!user || user.role !== 'ADMIN' || !hasPermission(user.role, 'issues:assign')) {
    return NextResponse.json({ message: 'Forbidden' }, { status: 403 });
  }

  try {
    const rawBody = await req.json().catch(() => null);
    if (!rawBody || typeof rawBody !== 'object') {
      return NextResponse.json({ message: 'Invalid JSON request body' }, { status: 400 });
    }

    const validated = AdminBulkTriageSchema.parse(rawBody);
    const uniqueIds = Array.from(new Set(validated.issueIds));

    let targetDepartment: { id: string; name: string } | null = null;
    if (validated.assignedDepartmentId) {
      const dept = await prisma.department.findFirst({
        where: { id: validated.assignedDepartmentId, isOperational: true },
        select: { id: true, name: true },
      });
      if (!dept) {
        return NextResponse.json(
          { message: 'Target department not found or is not operational.' },
          { status: 400 }
        );
      }
      targetDepartment = dept;
    }

    const existingIssues = await prisma.issue.findMany({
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
      },
    });

    if (existingIssues.length === 0) {
      return NextResponse.json({ message: 'No matching issues found.' }, { status: 404 });
    }

    if (validated.status !== undefined) {
      if (validated.status === 'REPORTED' && validated.assignedDepartmentId) {
        return NextResponse.json(
          { message: 'Cannot assign a department while setting status to REPORTED.' },
          { status: 400 }
        );
      }

      if (
        validated.status === 'VERIFICATION' &&
        existingIssues.some((issue) => !issue.afterImageUrl)
      ) {
        return NextResponse.json(
          { message: 'All selected tickets must have a completion photo before moving to verification.' },
          { status: 400 }
        );
      }

      if (
        validated.status === 'REJECTED' &&
        existingIssues.some(
          (issue) => issue.status === 'RESOLVED' || issue.status === 'VERIFICATION'
        )
      ) {
        return NextResponse.json(
          { message: 'Resolved or verification-stage tickets cannot be rejected.' },
          { status: 400 }
        );
      }

      if (
        existingIssues.some(
          (issue) => TERMINAL_STATUSES.has(issue.status) && issue.status !== validated.status
        )
      ) {
        return NextResponse.json(
          { message: 'Resolved or rejected tickets cannot be reopened via bulk triage.' },
          { status: 400 }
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

    await prisma.$transaction(async (tx) => {
      if (reassignedDepartmentIds.length > 0 && tx.issueHelper?.deleteMany) {
        await tx.issueHelper.deleteMany({
          where: { issueId: { in: reassignedDepartmentIds } },
        });
      }

      if (validated.status !== undefined) {
        const isRevertingToReported = validated.status === 'REPORTED';
        const reassignedSet = new Set(reassignedDepartmentIds);
        const idsToClearStaff = isRevertingToReported ? foundIds : reassignedDepartmentIds;
        const idsKeepingStaff = foundIds.filter((id) => !reassignedSet.has(id));

        if (idsToClearStaff.length > 0) {
          await tx.issue.updateMany({
            where: { id: { in: idsToClearStaff } },
            data: {
              assignedDepartmentId: isRevertingToReported
                ? null
                : validated.assignedDepartmentId,
              assignedStaffId: null,
              ...(validated.priority !== undefined ? { priority: validated.priority } : {}),
              status: validated.status,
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
            },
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
            })
          ),
          ipAddress: getClientIp(req),
          userAgent: req.headers.get('user-agent'),
        },
      });
    });

    if (validated.status !== undefined && statusChangedIssues.length > 0) {
      await Promise.all(
        statusChangedIssues.map(async (issue) => {
          await clearBlockerOnTerminalTransition?.(
            issue.id,
            validated.status!,
            issue.title,
            user,
            req
          ).catch(() => undefined);

          const statusMessage = getBulkStatusMessage(validated.status!, issue.title);
          if (statusMessage && issue.authorId && createNotification) {
            await createNotification(issue.authorId, statusMessage, issue.id).catch(() => undefined);
          }
        })
      );
    }

    if (targetDepartment) {
      await notifyDepartmentManagers(
        targetDepartment.id,
        `Admin bulk-routed ${foundIds.length} issue(s) to ${targetDepartment.name}.`,
        foundIds.length === 1 ? foundIds[0] : undefined
      ).catch((notifyErr) => {
        console.error('Failed to notify department managers after bulk triage:', notifyErr);
      });
    }

    return NextResponse.json({
      updatedCount: foundIds.length,
      updatedIds: foundIds,
      departmentName: targetDepartment?.name ?? null,
    });
  } catch (error) {
    if (error instanceof ZodError) {
      return NextResponse.json(
        { message: 'Validation failed', errors: error.errors },
        { status: 400 }
      );
    }
    console.error('Failed to bulk triage issues:', error);
    return NextResponse.json(
      { message: 'Failed to apply bulk triage updates' },
      { status: 500 }
    );
  }
}
