import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getAuthUser } from '@/lib/auth';
import { deleteImage, deleteImagesBulk } from '@/lib/cloudinary';
import { createAuditLog } from '@/lib/audit';
import { canViewInternalIssueData, canViewIssue } from '@/features/issues/utils/issue-permissions';
import {
  canViewParticipantEmails,
  sanitizeIssueParticipants,
} from '@/features/issues/utils/issue-privacy';
import { getLatestBlockerForIssue } from '@/features/issues/services/work-blocker.service';
import {
  formatIssueAuditLogsToWorkLogs,
  type IssueAuditLogRecord,
} from '@/features/issues/utils/issue-timeline';
import { slaPolicyToTargetMap } from '@/features/issues/utils/sla';
import { UploadValidationError } from '@/lib/upload-validation';
import { IssueService, IssueServiceError } from '@/features/issues/services/issue.service';
import { StudentUpdateIssueSchema, UpdateIssueSchema, WithdrawIssueSchema } from '@/shared';
import { ZodError } from 'zod';

export async function GET(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const user = await getAuthUser(req);
  if (!user) {
    return NextResponse.json({ message: 'Unauthorized' }, { status: 401 });
  }

  const { id } = await params;
  const includeEmails = canViewParticipantEmails(user);

  const issue = await prisma.issue.findUnique({
    where: { id },
    include: {
      author: { select: { name: true, ...(includeEmails ? { email: true } : {}) } },
      assignedDepartment: true,
      assignedStaff: {
        select: {
          id: true,
          name: true,
          ...(includeEmails ? { email: true } : {}),
          availability: true,
          specialty: true,
        },
      },
      helpers: {
        include: {
          user: {
            select: {
              id: true,
              name: true,
              ...(includeEmails ? { email: true } : {}),
              availability: true,
              specialty: true,
            },
          },
        },
      },
      upvotes: true,
      images: true,
      impacts: { where: { studentId: user.id }, select: { id: true } },
      comments: {
        where: user.role !== 'STAFF' && user.role !== 'ADMIN' ? { isInternal: false } : undefined,
        include: {
          author: {
            select: {
              id: true,
              name: true,
              ...(includeEmails ? { email: true } : {}),
              role: true,
            },
          },
        },
        orderBy: { createdAt: 'asc' },
      },
    },
  });

  if (!issue) {
    return NextResponse.json({ message: `Issue with ID ${id} not found` }, { status: 404 });
  }

  if (!canViewIssue(user, issue)) {
    return NextResponse.json({ message: 'You do not have access to this issue.' }, { status: 403 });
  }

  const canViewInternal = canViewInternalIssueData(user, issue);
  const comments = canViewInternal
    ? issue.comments
    : issue.comments?.filter((comment: { isInternal?: boolean }) => !comment.isInternal);

  const isAffected = user.id ? (issue.impacts?.length ?? 0) > 0 : undefined;
  const auditClient = (
    prisma as unknown as {
      auditLog?: {
        findMany: (args: unknown) => Promise<IssueAuditLogRecord[]>;
      };
    }
  ).auditLog;
  const slaPolicyClient = (
    prisma as unknown as {
      slaPolicy?: {
        findUnique: (args: { where: { id: string } }) => Promise<{
          criticalHours: number;
          highHours: number;
          mediumHours: number;
          lowHours: number;
        } | null>;
      };
    }
  ).slaPolicy;

  const [blocker, auditLogs, slaPolicy] = await Promise.all([
    getLatestBlockerForIssue(issue.id, issue.status),
    auditClient?.findMany
      ? auditClient
          .findMany({
            where: { targetType: 'Issue', targetId: issue.id },
            orderBy: { createdAt: 'asc' },
            take: 50,
            select: {
              id: true,
              action: true,
              createdAt: true,
              metadata: true,
              actor: { select: { id: true, name: true, role: true } },
            },
          })
          .catch(() => [])
      : Promise.resolve([]),
    slaPolicyClient?.findUnique
      ? slaPolicyClient.findUnique({ where: { id: 'default' } }).catch(() => null)
      : Promise.resolve(null),
  ]);

  const slaTargets = slaPolicyToTargetMap(slaPolicy);

  const workLogs = formatIssueAuditLogsToWorkLogs(auditLogs, {
    includeInternal: canViewInternal,
  });

  return NextResponse.json(
    sanitizeIssueParticipants(
      {
        id: issue.id,
        title: issue.title,
        description: issue.description,
        category: issue.category,
        status: issue.status,
        priority: issue.priority,
        location: issue.location,
        latitude: issue.latitude,
        longitude: issue.longitude,
        authorId: issue.authorId,
        assignedDepartmentId: issue.assignedDepartmentId,
        assignedStaffId: issue.assignedStaffId,
        createdAt: issue.createdAt,
        updatedAt: issue.updatedAt,
        affectedStudentsCount: issue.affectedStudentsCount,
        impactLevel: issue.impactLevel,
        supportVotesCount: issue.supportVotesCount,
        afterImageUrl: issue.afterImageUrl,
        rating: issue.rating,
        resolutionFeedback: issue.resolutionFeedback,
        author: issue.author,
        assignedDepartment: issue.assignedDepartment,
        assignedStaff: issue.assignedStaff,
        helpers: issue.helpers,
        upvotes: issue.upvotes,
        images: issue.images,
        comments,
        isAffected,
        blocker,
        workLogs,
        slaTargets,
      },
      includeEmails
    )
  );
}

const STUDENT_EDITABLE_FIELDS = new Set([
  'title',
  'description',
  'category',
  'location',
  'priority',
]);

export async function PATCH(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const user = await getAuthUser(req);
  if (!user) {
    return NextResponse.json({ message: 'Unauthorized' }, { status: 401 });
  }
  if (user.role !== 'ADMIN' && user.role !== 'STAFF' && user.role !== 'STUDENT') {
    return NextResponse.json({ message: 'Forbidden' }, { status: 403 });
  }

  const { id } = await params;

  try {
    // Parse request body
    const contentType = req.headers.get('content-type') || '';
    let rawData: Record<string, unknown> = {};
    let newFiles: File[] = [];

    if (contentType.includes('multipart/form-data')) {
      const formData = await req.formData();
      if (formData.has('title')) rawData.title = formData.get('title');
      if (formData.has('description')) rawData.description = formData.get('description');
      if (formData.has('category')) rawData.category = formData.get('category');
      if (formData.has('location')) rawData.location = formData.get('location');
      if (formData.has('status')) rawData.status = formData.get('status');
      if (formData.has('priority')) rawData.priority = formData.get('priority');
      if (formData.has('assignedDepartmentId')) rawData.assignedDepartmentId = formData.get('assignedDepartmentId');
      if (formData.has('assignedStaffId')) rawData.assignedStaffId = formData.get('assignedStaffId');
      if (formData.has('helperStaffIds')) {
        const rawHelpers = formData.get('helperStaffIds');
        if (typeof rawHelpers === 'string' && rawHelpers.trim().length > 0) {
          try {
            rawData.helperStaffIds = JSON.parse(rawHelpers);
          } catch {
            return NextResponse.json({ message: 'Invalid helperStaffIds format' }, { status: 400 });
          }
        } else {
          rawData.helperStaffIds = [];
        }
      }
      newFiles = formData.getAll('images') as File[];
    } else {
      try {
        const parsed = await req.json();
        if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
          return NextResponse.json({ message: 'Invalid JSON request body' }, { status: 400 });
        }
        rawData = parsed as Record<string, unknown>;
      } catch {
        return NextResponse.json({ message: 'Invalid JSON request body' }, { status: 400 });
      }
    }

    let updateData: Record<string, unknown>;
    if (user.role === 'STUDENT') {
      const hasDisallowedKey = Object.entries(rawData).some(
        ([key, val]) => val !== undefined && !STUDENT_EDITABLE_FIELDS.has(key)
      );
      if (hasDisallowedKey) {
        return NextResponse.json(
          {
            message:
              'Students can only edit report title, description, category, location, priority, or photos.',
          },
          { status: 403 }
        );
      }

      updateData = StudentUpdateIssueSchema.parse(rawData);
      const hasEditableValue = Object.values(updateData).some((v) => v !== undefined);
      if (!hasEditableValue && newFiles.length === 0) {
        return NextResponse.json(
          { message: 'Provide at least one field or photo to update.' },
          { status: 400 }
        );
      }
    } else {
      updateData = UpdateIssueSchema.parse(rawData);
    }

    // Delegate to service
    const updatedIssue = await IssueService.updateIssue(id, updateData, newFiles, user, req);
    return NextResponse.json(updatedIssue);
  } catch (error) {
    if (error instanceof ZodError) {
      return NextResponse.json({ message: 'Validation failed', errors: error.errors }, { status: 400 });
    }
    if (error instanceof UploadValidationError) {
      return NextResponse.json({ message: error.message }, { status: error.status });
    }
    if (error instanceof IssueServiceError) {
      return NextResponse.json({ message: error.message }, { status: error.status });
    }
    if (error instanceof Error) {
      return NextResponse.json({ message: 'Failed to update issue' }, { status: 500 });
    }
    return NextResponse.json({ message: 'Failed to update issue' }, { status: 500 });
  }
}

export async function DELETE(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const user = await getAuthUser(req);
  if (!user) {
    return NextResponse.json({ message: 'Unauthorized' }, { status: 401 });
  }
  if (user.role !== 'ADMIN' && user.role !== 'STUDENT') {
    return NextResponse.json({ message: 'Forbidden' }, { status: 403 });
  }

  const { id } = await params;

  const issue = await prisma.issue.findUnique({
    where: { id },
    include: { images: true },
  });

  if (!issue) {
    return NextResponse.json({ message: `Issue with ID ${id} not found` }, { status: 404 });
  }

  let withdrawReason: string | undefined;
  if (user.role === 'STUDENT') {
    if (issue.authorId !== user.id) {
      return NextResponse.json(
        { message: 'You can only withdraw issues you reported.' },
        { status: 403 }
      );
    }
    if (issue.status !== 'REPORTED') {
      return NextResponse.json(
        { message: 'Only REPORTED issues can be withdrawn before triage or assignment.' },
        { status: 409 }
      );
    }

    try {
      const contentType = req.headers.get('content-type') || '';
      if (contentType.includes('application/json')) {
        const body = await req.json();
        const parsed = WithdrawIssueSchema.safeParse(body);
        if (parsed.success && parsed.data.reason) {
          withdrawReason = parsed.data.reason;
        }
      }
    } catch {
      // Ignore empty body on DELETE
    }
  }

  const publicIdsToDelete = (issue.images ?? []).map((img) => img.public_id);
  if (issue.afterImagePublicId) {
    publicIdsToDelete.push(issue.afterImagePublicId);
  }
  if (publicIdsToDelete.length > 0) {
    await deleteImagesBulk(publicIdsToDelete);
  }

  await prisma.issue.delete({ where: { id } });

  const notificationClient = (
    prisma as unknown as {
      notification?: { deleteMany?: (args: unknown) => Promise<unknown> };
    }
  ).notification;
  if (notificationClient?.deleteMany) {
    await Promise.resolve(notificationClient.deleteMany({ where: { issueId: id } })).catch(() => {});
  }

  await createAuditLog({
    req,
    actor: user,
    action: user.role === 'STUDENT' ? 'student.issue.withdraw' : 'admin.issue.delete',
    targetType: 'Issue',
    targetId: id,
    metadata: {
      title: issue.title,
      category: issue.category,
      location: issue.location,
      status: issue.status,
      assignedDepartmentId: issue.assignedDepartmentId,
      assignedStaffId: issue.assignedStaffId,
      ...(withdrawReason ? { reason: withdrawReason } : {}),
    },
  });

  return NextResponse.json({
    message:
      user.role === 'STUDENT'
        ? 'Issue withdrawn successfully'
        : 'Issue deleted successfully',
  });
}
