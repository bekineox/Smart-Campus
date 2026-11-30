import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getAuthUser } from '@/lib/auth';
import { uploadImageBuffer, deleteImage, resolveImageUploadError } from '@/lib/cloudinary';
import {
  canExecuteIssueWork,
  getIssueExecuteForbiddenMessage,
} from '@/features/issues/utils/issue-permissions';
import { validateImageUpload } from '@/lib/upload-validation';

export async function POST(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const user = await getAuthUser(req);
  if (!user || (user.role !== 'STAFF' && user.role !== 'ADMIN')) {
    return NextResponse.json({ message: 'Forbidden' }, { status: 403 });
  }

  try {
    const { id } = await params;

    const issue = await prisma.issue.findUnique({
      where: { id },
      include: { helpers: { select: { userId: true } } },
    });
    if (!issue) {
      return NextResponse.json({ message: `Issue with ID ${id} not found` }, { status: 404 });
    }

    if (!canExecuteIssueWork(user, issue)) {
      return NextResponse.json({ message: getIssueExecuteForbiddenMessage(user) }, { status: 403 });
    }

    const formData = await req.formData();
    const file = (formData.get('image') || formData.get('file')) as File;

    // Full validation: metadata, magic-byte content sniffing, dimensions.
    const buffer = await validateImageUpload(file, { fieldName: 'Completion photo' });

    // Upload the replacement image before deleting any existing asset so failed
    // uploads never leave the ticket with a broken/deleted after-photo URL.
    const result = await uploadImageBuffer(buffer, 'smart-campus/issues');
    const previousPublicId = issue.afterImagePublicId;

    const updated = await prisma.issue.update({
      where: { id },
      data: {
        afterImageUrl: result.url,
        afterImagePublicId: result.publicId,
      },
    });

    if (previousPublicId && previousPublicId !== result.publicId) {
      await deleteImage(previousPublicId);
    }

    return NextResponse.json(updated);
  } catch (error) {
    const resolved = resolveImageUploadError(error, 'Failed to upload after photo');
    if (resolved.status >= 500) {
      console.error('After-photo upload error:', error);
    }
    return NextResponse.json({ message: resolved.message }, { status: resolved.status });
  }
}
