import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getAuthUser } from '@/lib/auth';
import { uploadImageBuffer, deleteImage } from '@/lib/cloudinary';
import { createNotification, notifyDepartmentManagers } from '@/lib/notifications';
import { createAuditLog } from '@/lib/audit';
import { canUpdateIssue, canViewInternalIssueData, canViewIssue, getIssueUpdateForbiddenMessage } from '@/lib/issue-permissions';
import { UploadValidationError, validateIssueImageFiles } from '@/lib/upload-validation';

const issueInclude = {
  author: { select: { name: true, email: true } },
  assignedDepartment: true,
  assignedStaff: { select: { id: true, name: true, email: true } },
  upvotes: true,
  images: true,
};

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
      ...issueInclude,
      impacts: user.id
        ? { where: { studentId: user.id }, select: { id: true } }
        : false,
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

  const { impacts, ...rest } = issue as any;
  const canViewInternal = canViewInternalIssueData(user, issue);
  const comments = canViewInternal
    ? rest.comments
    : rest.comments?.filter((comment: { isInternal?: boolean }) => !comment.isInternal);

  return NextResponse.json({
    ...rest,
    comments,
    isAffected: user.id ? (impacts?.length ?? 0) > 0 : undefined,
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
    const contentType = req.headers.get('content-type') || '';
    let updateData: any = {};
    let newFiles: File[] = [];

    if (contentType.includes('multipart/form-data')) {
      const formData = await req.formData();
      if (formData.has('status')) updateData.status = formData.get('status');
      if (formData.has('priority')) updateData.priority = formData.get('priority');
      if (formData.has('assignedDepartmentId')) updateData.assignedDepartmentId = formData.get('assignedDepartmentId');
      if (formData.has('assignedStaffId')) updateData.assignedStaffId = formData.get('assignedStaffId');
      newFiles = formData.getAll('images') as File[];
    } else {
      const body = await req.json();
      const allowedFields = ['status', 'priority', 'assignedDepartmentId', 'assignedStaffId'] as const;
      updateData = allowedFields.reduce<Record<string, unknown>>((acc, field) => {
        if (Object.prototype.hasOwnProperty.call(body, field)) {
          acc[field] = body[field];
        }
        return acc;
      }, {});
    }

    const existingIssue = await prisma.issue.findUnique({ where: { id } });
    if (!existingIssue) {
      return NextResponse.json({ message: `Issue with ID ${id} not found` }, { status: 404 });
    }

    if (!canUpdateIssue(user, existingIssue)) {
      return NextResponse.json({ message: getIssueUpdateForbiddenMessage(user) }, { status: 403 });
    }

    const validStatuses = ['REPORTED', 'ASSIGNED', 'IN_PROGRESS', 'VERIFICATION', 'RESOLVED', 'REJECTED'];
    const validPriorities = ['LOW', 'MEDIUM', 'HIGH', 'CRITICAL'];
    if (updateData.status && !validStatuses.includes(String(updateData.status))) {
      return NextResponse.json({ message: 'Invalid issue status.' }, { status: 400 });
    }
    if (updateData.priority && !validPriorities.includes(String(updateData.priority))) {
      return NextResponse.json({ message: 'Invalid issue priority.' }, { status: 400 });
    }

    if (user.role === 'STAFF') {
      if ('assignedDepartmentId' in updateData && updateData.assignedDepartmentId !== existingIssue.assignedDepartmentId) {
        return NextResponse.json({ message: 'Only admins can route issues between departments.' }, { status: 403 });
      }

      if ('assignedStaffId' in updateData) {
        if (!user.isManager) {
          return NextResponse.json({ message: 'Only department managers can assign technicians.' }, { status: 403 });
        }

        const assignedStaffId = updateData.assignedStaffId || null;
        updateData.assignedStaffId = assignedStaffId;
        if (assignedStaffId) {
          const staff = await prisma.user.findFirst({
            where: {
              id: assignedStaffId,
              role: 'STAFF',
              departmentId: user.departmentId || undefined,
            },
            select: { id: true },
          });
          if (!staff) {
            return NextResponse.json({ message: 'Assigned technician must belong to your department.' }, { status: 403 });
          }
        }
      }
    } else if (user.role === 'ADMIN') {
      const nextDepartmentId =
        'assignedDepartmentId' in updateData
          ? (updateData.assignedDepartmentId || null)
          : existingIssue.assignedDepartmentId;
      const nextStaffId =
        'assignedStaffId' in updateData
          ? (updateData.assignedStaffId || null)
          : existingIssue.assignedStaffId;

      updateData.assignedDepartmentId = 'assignedDepartmentId' in updateData ? nextDepartmentId : updateData.assignedDepartmentId;
      updateData.assignedStaffId = 'assignedStaffId' in updateData ? nextStaffId : updateData.assignedStaffId;

      if (nextDepartmentId) {
        const department = await prisma.department.findFirst({
          where: { id: nextDepartmentId, isOperational: true },
          select: { id: true },
        });
        if (!department) {
          return NextResponse.json({ message: 'Assigned department must exist and be operational.' }, { status: 400 });
        }
      }

      if (nextStaffId) {
        if (!nextDepartmentId) {
          return NextResponse.json({ message: 'Assign a department before assigning staff.' }, { status: 400 });
        }
        const staff = await prisma.user.findFirst({
          where: { id: nextStaffId, role: 'STAFF', departmentId: nextDepartmentId },
          select: { id: true },
        });
        if (!staff) {
          return NextResponse.json({ message: 'Assigned staff must belong to the assigned department.' }, { status: 400 });
        }
      }
    }

    Object.keys(updateData).forEach((key) => {
      if (updateData[key] === undefined) delete updateData[key];
    });

    // Replace images if provided
    if (newFiles.length > 0) {
      const validImageFiles = validateIssueImageFiles(newFiles);
      const existingImages = await prisma.issueImage.findMany({ where: { issueId: id } });
      await Promise.all(
        existingImages.map((img) => deleteImage(img.public_id))
      );
      await prisma.issueImage.deleteMany({ where: { issueId: id } });

      const uploadPromises = validImageFiles
        .map(async (file) => {
          const bytes = await file.arrayBuffer();
          return uploadImageBuffer(Buffer.from(bytes), 'smart-campus/issues');
        });

      const uploadResults = await Promise.all(uploadPromises);
      await Promise.all(
        uploadResults.map((result) =>
          prisma.issueImage.create({
            data: {
              secure_url: result.url,
              public_id: result.publicId,
              issueId: id,
            },
          })
        )
      );
    }

    const updatedIssue = await prisma.issue.update({
      where: { id },
      data: updateData,
      include: issueInclude,
    });

    if (updateData.status && updatedIssue.authorId) {
      let message = '';
      if (updateData.status === 'ASSIGNED') message = 'Your report has been assigned.';
      else if (updateData.status === 'IN_PROGRESS') message = 'Your report is now in progress.';
      else if (updateData.status === 'RESOLVED') message = 'Your report has been resolved.';
      else if (updateData.status === 'VERIFICATION') message = 'Your report has been marked as fixed. Please verify.';
      else if (updateData.status === 'REJECTED') message = 'Your report has been rejected.';

      if (message) {
        await createNotification(updatedIssue.authorId, message, id);
      }
    }

    if (updateData.assignedStaffId) {
      await createNotification(
        updateData.assignedStaffId,
        `You have been assigned to the issue: "${updatedIssue.title}"`,
        id
      );
    }

    if (updateData.assignedDepartmentId) {
      await notifyDepartmentManagers(
        updateData.assignedDepartmentId,
        `The issue "${updatedIssue.title}" has been manually routed to your department.`,
        id
      );
    }

    if (user.role === 'ADMIN') {
      await createAuditLog({
        req,
        actor: user,
        action: 'admin.issue.update',
        targetType: 'Issue',
        targetId: id,
        metadata: {
          changedFields: Object.keys(updateData),
          before: {
            status: existingIssue.status,
            priority: existingIssue.priority,
            assignedDepartmentId: existingIssue.assignedDepartmentId,
            assignedStaffId: existingIssue.assignedStaffId,
          },
          after: {
            status: updatedIssue.status,
            priority: updatedIssue.priority,
            assignedDepartmentId: updatedIssue.assignedDepartmentId,
            assignedStaffId: updatedIssue.assignedStaffId,
          },
        },
      });
    }

    return NextResponse.json(updatedIssue);
  } catch (error: any) {
    if (error instanceof UploadValidationError) {
      return NextResponse.json({ message: error.message }, { status: error.status });
    }
    return NextResponse.json({ message: error.message || 'Failed to update issue' }, { status: 500 });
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

  await Promise.all(issue.images.map((img) => deleteImage(img.public_id)));
  if (issue.afterImagePublicId) {
    await deleteImage(issue.afterImagePublicId);
  }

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
