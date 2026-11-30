import { NextResponse } from 'next/server';
import { getAuthUser } from '@/lib/auth';
import {
  deleteImage,
  extractCommentImagePublicId,
  resolveImageUploadError,
  uploadImageBuffer,
} from '@/lib/cloudinary';
import { prisma } from '@/lib/prisma';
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

export async function DELETE(req: Request) {
  const user = await getAuthUser(req);
  if (!user) {
    return NextResponse.json({ message: 'Unauthorized' }, { status: 401 });
  }

  const body = (await req.json().catch(() => null)) as { imageUrl?: unknown } | null;
  const imageUrl = typeof body?.imageUrl === 'string' ? body.imageUrl.trim() : '';
  const publicId = extractCommentImagePublicId(imageUrl);

  if (!publicId) {
    return NextResponse.json(
      { message: 'Valid comment attachment URL is required' },
      { status: 400 }
    );
  }

  // Never allow deleting an image that is already persisted on an existing comment
  const commentClient = (
    prisma as unknown as {
      comment?: {
        findFirst?: (args: unknown) => Promise<{ id: string } | null>;
      };
    }
  ).comment;

  if (commentClient?.findFirst) {
    const linked = await Promise.resolve(
      commentClient.findFirst({
        where: { imageUrl },
        select: { id: true },
      })
    ).catch(() => null);

    if (linked) {
      return NextResponse.json(
        { message: 'Attachment is already linked to a posted comment' },
        { status: 409 }
      );
    }
  }

  await deleteImage(publicId);
  return NextResponse.json({ success: true, publicId });
}
