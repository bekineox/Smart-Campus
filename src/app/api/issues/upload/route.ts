import { NextResponse } from 'next/server';
import { getAuthUser } from '@/lib/auth';
import { uploadImageBuffer } from '@/lib/cloudinary';
import { validateImageFile } from '@/lib/upload-validation';

export async function POST(req: Request) {
  const user = await getAuthUser(req);
  if (!user) {
    return NextResponse.json({ message: 'Unauthorized' }, { status: 401 });
  }

  try {
    const formData = await req.formData();
    const file = formData.get('file') as File;
    if (!file || file.size === 0) {
      return NextResponse.json({ message: 'No file uploaded' }, { status: 400 });
    }
    const validation = validateImageFile(file);
    if (!validation.valid) {
      return NextResponse.json({ message: validation.error }, { status: 400 });
    }

    const bytes = await file.arrayBuffer();
    const result = await uploadImageBuffer(Buffer.from(bytes), 'smart-campus/comments');

    return NextResponse.json([{ url: result.url, publicId: result.publicId }]);
  } catch (error: any) {
    return NextResponse.json({ message: error.message || 'Failed to upload image' }, { status: 500 });
  }
}
