import { NextResponse } from 'next/server';
import { getAuthUser } from '@/lib/auth';
import { uploadImageBuffer, resolveImageUploadError } from '@/lib/cloudinary';
import { validateImageUpload } from '@/lib/upload-validation';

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
    const resolved = resolveImageUploadError(error, 'Failed to upload image');
    if (resolved.status >= 500) {
      console.error('Comment image upload error:', error);
    }
    return NextResponse.json({ message: resolved.message }, { status: resolved.status });
  }
}
