import { NextResponse } from 'next/server';
import type { Prisma } from '@prisma/client';
import { revalidatePath } from 'next/cache';
import { prisma } from '@/lib/prisma';
import { createAuditLog } from '@/lib/audit';
import { deleteImage } from '@/lib/cloudinary';
import { parseJsonBody } from '@/lib/auth-service';
import { requireUnionCmsEditor } from '@/features/union-cms/auth';
import { PageBlockUpsertSchema } from '@/features/union-cms/schemas';

export async function GET(req: Request) {
  const auth = await requireUnionCmsEditor(req);
  if (!auth.ok) return auth.response;

  const { searchParams } = new URL(req.url);
  const pageKey = searchParams.get('pageKey')?.trim();

  const blocks = await prisma.unionPageBlock.findMany({
    where: pageKey ? { pageKey } : undefined,
    orderBy: [{ pageKey: 'asc' }, { sectionKey: 'asc' }],
  });

  return NextResponse.json({ blocks });
}

export async function PUT(req: Request) {
  const auth = await requireUnionCmsEditor(req);
  if (!auth.ok) return auth.response;

  const rawBody = await parseJsonBody(req);
  const parsed = PageBlockUpsertSchema.safeParse(rawBody);
  if (!parsed.success) {
    return NextResponse.json(
      { message: 'Validation failed', errors: parsed.error.errors },
      { status: 400 }
    );
  }

  const data = parsed.data;
  const existing = await prisma.unionPageBlock.findUnique({
    where: { pageKey_sectionKey: { pageKey: data.pageKey, sectionKey: data.sectionKey } },
    select: { id: true, imagePublicId: true },
  });

  const saved = await prisma.unionPageBlock.upsert({
    where: { pageKey_sectionKey: { pageKey: data.pageKey, sectionKey: data.sectionKey } },
    update: {
      eyebrow: data.eyebrow ?? null,
      headline: data.headline ?? null,
      subheadline: data.subheadline ?? null,
      body: data.body ?? null,
      ctaLabel: data.ctaLabel ?? null,
      ctaHref: data.ctaHref ?? null,
      secondaryCtaLabel: data.secondaryCtaLabel ?? null,
      secondaryCtaHref: data.secondaryCtaHref ?? null,
      imageUrl: data.imageUrl ?? null,
      imagePublicId: data.imagePublicId ?? null,
      imageAlt: data.imageAlt ?? null,
      metaJson: (data.metaJson ?? null) as Prisma.InputJsonValue,
      updatedById: auth.user.id,
    },
    create: {
      pageKey: data.pageKey,
      sectionKey: data.sectionKey,
      eyebrow: data.eyebrow ?? null,
      headline: data.headline ?? null,
      subheadline: data.subheadline ?? null,
      body: data.body ?? null,
      ctaLabel: data.ctaLabel ?? null,
      ctaHref: data.ctaHref ?? null,
      secondaryCtaLabel: data.secondaryCtaLabel ?? null,
      secondaryCtaHref: data.secondaryCtaHref ?? null,
      imageUrl: data.imageUrl ?? null,
      imagePublicId: data.imagePublicId ?? null,
      imageAlt: data.imageAlt ?? null,
      metaJson: (data.metaJson ?? null) as Prisma.InputJsonValue,
      updatedById: auth.user.id,
    },
  });

  if (
    existing?.imagePublicId &&
    existing.imagePublicId !== data.imagePublicId &&
    existing.imagePublicId.startsWith('smart-campus/union/')
  ) {
    await deleteImage(existing.imagePublicId);
  }

  await createAuditLog({
    req,
    actor: auth.user,
    action: 'union.cms.block.upsert',
    targetType: 'UnionPageBlock',
    targetId: saved.id,
    metadata: { pageKey: data.pageKey, sectionKey: data.sectionKey },
  });

  revalidatePath('/');
  revalidatePath('/about');
  return NextResponse.json({ block: saved });
}

export async function DELETE(req: Request) {
  const auth = await requireUnionCmsEditor(req);
  if (!auth.ok) return auth.response;

  const { searchParams } = new URL(req.url);
  const pageKey = searchParams.get('pageKey')?.trim();
  const sectionKey = searchParams.get('sectionKey')?.trim();
  if (!pageKey || !sectionKey) {
    return NextResponse.json(
      { message: 'pageKey and sectionKey query parameters are required.' },
      { status: 400 }
    );
  }

  const existing = await prisma.unionPageBlock.findUnique({
    where: { pageKey_sectionKey: { pageKey, sectionKey } },
    select: { id: true, imagePublicId: true },
  });

  if (!existing) {
    return NextResponse.json({ message: 'Block not found' }, { status: 404 });
  }

  await prisma.unionPageBlock.delete({ where: { id: existing.id } });
  if (existing.imagePublicId?.startsWith('smart-campus/union/')) {
    await deleteImage(existing.imagePublicId);
  }

  await createAuditLog({
    req,
    actor: auth.user,
    action: 'union.cms.block.reset',
    targetType: 'UnionPageBlock',
    targetId: existing.id,
    metadata: { pageKey, sectionKey },
  });

  return NextResponse.json({ deleted: true });
}
