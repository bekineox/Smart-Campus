import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getAuthUser } from '@/lib/auth';
import { deleteImage, deleteImagesBulk } from '@/lib/cloudinary';
import { createAuditLog } from '@/lib/audit';
import { canViewInternalIssueData, canViewIssue } from '@/features/issues/utils/issue-permissions';
import { getLatestBlockerForIssue } from '@/features/issues/services/work-blocker.service';
import {
  formatIssueAuditLogsToWorkLogs,
  type IssueAuditLogRecord,
} from '@/features/issues/utils/issue-timeline';
import { UploadValidationError } from '@/lib/upload-validation';
import { IssueService, IssueServiceError } from '@/features/issues/services/issue.service';
import { UpdateIssueSchema } from '@/shared';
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

  const issue = await prisma.issue.findUnique({
    where: { id },
    include: {
      author: { select: { name: true, email: true } },
      assignedDepartment: true,
      assignedStaff: { select: { id: true, name: true, email: true, availability: true, specialty: true } },
      helpers: {
        include: {
          user: {
            select: { id: true, name: true, email: true, availability: true, specialty: true },
          },
        },
      },
      upvotes: true,
      images: true,
      impacts: { where: { studentId: user.id }, select: { id: true } },
      comments: {
        where: user.role !== 'STAFF' && user.role !== 'ADMIN' ? { isInternal: false } : undefined,
        include: {
          author: { select: { id: true, name: true, email: true, role: true } },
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

  const [blocker, auditLogs] = await Promise.all([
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
  ]);

  const workLogs = formatIssueAuditLogsToWorkLogs(auditLogs, {
    includeInternal: canViewInternal,
  });

  return NextResponse.json({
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
  });
}

export async function PATCH(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const user = await getAuthUser(req);
  if (!user || (user.role !== 'ADMIN' && user.role !== 'STAFF')) {
    return NextResponse.json({ message: 'Forbidden' }, { status: 403 });
  }

  const { id } = await params;

  try {
    // Parse request body
    const contentType = req.headers.get('content-type') || '';
    let updateData: Record<string, unknown> = {};
    let newFiles: File[] = [];

    if (contentType.includes('multipart/form-data')) {
      const formData = await req.formData();
      if (formData.has('status')) updateData.status = formData.get('status');
      if (formData.has('priority')) updateData.priority = formData.get('priority');
      if (formData.has('assignedDepartmentId')) updateData.assignedDepartmentId = formData.get('assignedDepartmentId');
      if (formData.has('assignedStaffId')) updateData.assignedStaffId = formData.get('assignedStaffId');
      if (formData.has('helperStaffIds')) {
        const rawHelpers = formData.get('helperStaffIds');
        if (typeof rawHelpers === 'string' && rawHelpers.trim().length > 0) {
          try {
            updateData.helperStaffIds = JSON.parse(rawHelpers);
          } catch {
            return NextResponse.json({ message: 'Invalid helperStaffIds format' }, { status: 400 });
          }
        } else {
          updateData.helperStaffIds = [];
        }
      }
      newFiles = formData.getAll('images') as File[];
    } else {
      updateData = await req.json();
    }

    updateData = UpdateIssueSchema.parse(updateData);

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
  if (!user || user.role !== 'ADMIN') {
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

  const publicIdsToDelete = issue.images.map((img) => img.public_id);
  if (issue.afterImagePublicId) {
    publicIdsToDelete.push(issue.afterImagePublicId);
  }
  await deleteImagesBulk(publicIdsToDelete);

  await prisma.issue.delete({ where: { id } });

  await createAuditLog({
    req,
    actor: user,
    action: 'admin.issue.delete',
    targetType: 'Issue',
    targetId: id,
    metadata: {
      title: issue.title,
      status: issue.status,
      assignedDepartmentId: issue.assignedDepartmentId,
      assignedStaffId: issue.assignedStaffId,
    },
  });

  return NextResponse.json({ message: 'Issue deleted successfully' });
}
