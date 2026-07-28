import { NextResponse } from 'next/server';
import { getAuthUser } from '@/lib/auth';
import { uploadImageBuffer } from '@/lib/cloudinary';
import { UploadValidationError, validateImageFile } from '@/lib/upload-validation';

export async function POST(req: Request) {
  const user = await getAuthUser(req);
  if (!user) {
    return NextResponse.json({ message: 'Unauthorized' }, { status: 401 });
  }

  try {
    const formData = await req.formData();
    const file = formData.get('file') as File;
    validateImageFile(file, { fieldName: 'Comment image' });

    const bytes = await file.arrayBuffer();
    const result = await uploadImageBuffer(Buffer.from(bytes), 'smart-campus/comments');

    return NextResponse.json([{ url: result.url, publicId: result.publicId }]);
  } catch (error) {
    if (error instanceof UploadValidationError) {
      return NextResponse.json({ message: error.message }, { status: error.status });
    }
    return NextResponse.json(
      { message: error instanceof Error ? error.message : 'Failed to upload image' },
      { status: 500 }
    );
  }
}
