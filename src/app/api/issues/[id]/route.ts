import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getAuthUser } from '@/lib/auth';
import { uploadImageBuffer, deleteImage } from '@/lib/cloudinary';
import { createNotification, notifyDepartmentManagers } from '@/lib/notifications';
import type { Prisma } from '@prisma/client';

const issueInclude = {
  author: { select: { name: true, email: true } },
  assignedDepartment: true,
  assignedStaff: { select: { id: true, name: true, email: true } },
  upvotes: true,
  images: true,
} satisfies Prisma.IssueInclude;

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

  const { impacts, ...rest } = issue as any;

  return NextResponse.json({
    ...rest,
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
      updateData = await req.json();
    }

    // Replace images if provided
    if (newFiles.length > 0) {
      const existingImages = await prisma.issueImage.findMany({ where: { issueId: id } });
      await Promise.all(
        existingImages.map((img) => deleteImage(img.public_id))
      );
      await prisma.issueImage.deleteMany({ where: { issueId: id } });

      const uploadPromises = newFiles
        .filter((file) => file && file.size > 0)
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

    return NextResponse.json(updatedIssue);
  } catch (error: any) {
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

  return NextResponse.json({ message: 'Issue deleted successfully' });
}
