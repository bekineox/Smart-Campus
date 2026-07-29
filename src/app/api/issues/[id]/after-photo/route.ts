import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getAuthUser } from '@/lib/auth';
import { uploadImageBuffer, deleteImage } from '@/lib/cloudinary';
import { canUpdateIssue, getIssueUpdateForbiddenMessage } from '@/lib/issue-permissions';
import { UploadValidationError, validateImageUpload } from '@/lib/upload-validation';

export async function POST(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const user = await getAuthUser(req);
  if (!user || (user.role !== 'STAFF' && user.role !== 'ADMIN')) {
    return NextResponse.json({ message: 'Forbidden' }, { status: 403 });
  }

  const { id } = await params;

  const issue = await prisma.issue.findUnique({ where: { id } });
  if (!issue) {
    return NextResponse.json({ message: `Issue with ID ${id} not found` }, { status: 404 });
  }

  if (!canUpdateIssue(user, issue)) {
    return NextResponse.json({ message: getIssueUpdateForbiddenMessage(user) }, { status: 403 });
  }

  try {
    const formData = await req.formData();
    const file = (formData.get('image') || formData.get('file')) as File;
    // Full validation: metadata, magic-byte content sniffing, dimensions.
    const buffer = await validateImageUpload(file, { fieldName: 'Completion photo' });

    if (issue.afterImagePublicId) {
      await deleteImage(issue.afterImagePublicId);
    }

    const result = await uploadImageBuffer(buffer, 'smart-campus/issues');

    const updated = await prisma.issue.update({
      where: { id },
      data: {
        afterImageUrl: result.url,
        afterImagePublicId: result.publicId,
      },
    });

    return NextResponse.json(updated);
  } catch (error) {
    if (error instanceof UploadValidationError) {
      return NextResponse.json({ message: error.message }, { status: error.status });
    }
    return NextResponse.json(
      { message: error instanceof Error ? error.message : 'Failed to upload after photo' },
      { status: 500 }
    );
  }
}
