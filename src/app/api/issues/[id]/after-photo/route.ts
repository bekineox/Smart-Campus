import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getAuthUser } from '@/lib/auth';
import { uploadImageBuffer, deleteImage } from '@/lib/cloudinary';

export async function POST(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const user = await getAuthUser(req);
  if (!user || user.role !== 'STAFF') {
    return NextResponse.json({ message: 'Forbidden' }, { status: 403 });
  }

  const { id } = await params;

  const issue = await prisma.issue.findUnique({ where: { id } });
  if (!issue) {
    return NextResponse.json({ message: `Issue with ID ${id} not found` }, { status: 404 });
  }

  if (!user.isManager && issue.assignedStaffId !== user.id) {
    return NextResponse.json({ message: 'You are not assigned to this issue.' }, { status: 403 });
  }

  try {
    const formData = await req.formData();
    const file = formData.get('image') as File;
    if (!file || file.size === 0) {
      return NextResponse.json({ message: 'No file uploaded' }, { status: 400 });
    }

    if (issue.afterImagePublicId) {
      await deleteImage(issue.afterImagePublicId);
    }

    const bytes = await file.arrayBuffer();
    const result = await uploadImageBuffer(Buffer.from(bytes), 'smart-campus/issues');

    const updated = await prisma.issue.update({
      where: { id },
      data: {
        afterImageUrl: result.url,
        afterImagePublicId: result.publicId,
      },
    });

    return NextResponse.json(updated);
  } catch (error: any) {
    return NextResponse.json({ message: error.message || 'Failed to upload after photo' }, { status: 500 });
  }
}
