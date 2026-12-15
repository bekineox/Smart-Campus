import { NextResponse } from 'next/server';
import { createAuditLog } from '@/lib/audit';
import {
  deleteImage,
  extractUnionMediaPublicId,
  resolveImageUploadError,
  uploadImageBuffer,
} from '@/lib/cloudinary';
import { validateImageUpload } from '@/lib/upload-validation';
import { requireUnionCmsEditor } from '@/features/union-cms/auth';

export async function POST(req: Request) {
  const auth = await requireUnionCmsEditor(req);
  if (!auth.ok) return auth.response;

  try {
    const formData = await req.formData();
    const file = formData.get('file');
    if (!(file instanceof File)) {
      return NextResponse.json(
        { message: 'Union media image file is required.' },
        { status: 400 }
      );
    }
    const buffer = await validateImageUpload(file, { fieldName: 'Union media image' });
    const result = await uploadImageBuffer(buffer, 'smart-campus/union');

    await createAuditLog({
      req,
      actor: auth.user,
      action: 'union.cms.media.upload',
      targetType: 'UnionMedia',
      targetId: result.publicId,
      metadata: { url: result.url },
    });

    return NextResponse.json({ url: result.url, publicId: result.publicId }, { status: 201 });
  } catch (error) {
    const resolved = resolveImageUploadError(error, 'Failed to upload Union Studio photo');
    if (resolved.status >= 500) {
      console.error('Union Studio media upload error:', error);
    }
    return NextResponse.json({ message: resolved.message }, { status: resolved.status });
  }
}

export async function DELETE(req: Request) {
  const auth = await requireUnionCmsEditor(req);
  if (!auth.ok) return auth.response;

  const body = (await req.json().catch(() => null)) as {
    imageUrl?: unknown;
    publicId?: unknown;
  } | null;

  const explicitPublicId =
    typeof body?.publicId === 'string' && body.publicId.startsWith('smart-campus/union/')
      ? body.publicId.trim()
      : null;
  const parsedFromUrl =
    typeof body?.imageUrl === 'string' ? extractUnionMediaPublicId(body.imageUrl.trim()) : null;

  const publicId = explicitPublicId ?? parsedFromUrl;
  if (!publicId) {
    return NextResponse.json(
      { message: 'Valid Union Studio asset URL or publicId is required.' },
      { status: 400 }
    );
  }

  await deleteImage(publicId);
  await createAuditLog({
    req,
    actor: auth.user,
    action: 'union.cms.media.delete',
    targetType: 'UnionMedia',
    targetId: publicId,
  });

  return NextResponse.json({ deleted: true, publicId });
}
