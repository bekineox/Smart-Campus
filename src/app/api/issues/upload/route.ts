import { NextResponse } from 'next/server';
import { getAuthUser } from '@/lib/auth';
import { uploadImageBuffer } from '@/lib/cloudinary';
import { UploadValidationError, validateImageUpload } from '@/lib/upload-validation';

export async function POST(req: Request) {
  const user = await getAuthUser(req);
  if (!user) {
    return NextResponse.json({ message: 'Unauthorized' }, { status: 401 });
  }

  try {
    const formData = await req.formData();
    const file = formData.get('file') as File;

    // Full validation: metadata (type/size), magic-byte content sniffing,
    // and dimension bounds. Returns the verified bytes.
    const buffer = await validateImageUpload(file, { fieldName: 'Comment image' });

    const result = await uploadImageBuffer(buffer, 'smart-campus/comments');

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
