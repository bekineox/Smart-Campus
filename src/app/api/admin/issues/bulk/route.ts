import { NextResponse } from 'next/server';
import { ZodError } from 'zod';
import { prisma } from '@/lib/prisma';
import { getAuthUser, getClientIp } from '@/lib/auth';
import { AdminBulkTriageSchema } from '@/shared';
import { notifyDepartmentManagers } from '@/features/notifications/services/notification.service';

export async function POST(req: Request) {
  const user = await getAuthUser(req);
  if (!user || user.role !== 'ADMIN') {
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
        status: true,
        priority: true,
        assignedDepartmentId: true,
      },
    });

    if (existingIssues.length === 0) {
      return NextResponse.json({ message: 'No matching issues found.' }, { status: 404 });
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

    await prisma.$transaction(async (tx) => {
      if (validated.status !== undefined) {
        await tx.issue.updateMany({
          where: { id: { in: foundIds } },
          data: {
            ...(validated.assignedDepartmentId !== undefined
              ? { assignedDepartmentId: validated.assignedDepartmentId }
              : {}),
            ...(validated.assignedDepartmentId === null ? { assignedStaffId: null } : {}),
            ...(validated.priority !== undefined ? { priority: validated.priority } : {}),
            status: validated.status,
          },
        });
      } else if (validated.assignedDepartmentId) {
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
        if (nonReportedIds.length > 0) {
          await tx.issue.updateMany({
            where: { id: { in: nonReportedIds } },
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
