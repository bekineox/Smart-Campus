import { NextResponse } from 'next/server';
import { createAuditLog } from '@/lib/audit';
import { parseJsonBody } from '@/lib/auth-service';
import { requireUnionCmsEditor } from '@/features/union-cms/auth';
import {
  deleteUnionResource,
  isUnionCmsResource,
  listUnionResource,
  saveUnionResource,
} from '@/features/union-cms/crud-handlers';

export async function GET(
  req: Request,
  { params }: { params: Promise<{ resource: string }> }
) {
  const auth = await requireUnionCmsEditor(req);
  if (!auth.ok) return auth.response;

  const { resource } = await params;
  if (!isUnionCmsResource(resource)) {
    return NextResponse.json({ message: 'Unknown CMS resource' }, { status: 404 });
  }

  const items = await listUnionResource(resource);
  return NextResponse.json({ items });
}

export async function POST(
  req: Request,
  { params }: { params: Promise<{ resource: string }> }
) {
  const auth = await requireUnionCmsEditor(req);
  if (!auth.ok) return auth.response;

  const { resource } = await params;
  if (!isUnionCmsResource(resource)) {
    return NextResponse.json({ message: 'Unknown CMS resource' }, { status: 404 });
  }

  const rawBody = await parseJsonBody(req);
  const result = await saveUnionResource(resource, rawBody, auth.user.id);

  if (result.status < 400) {
    const itemId =
      typeof (result.body.item as { id?: unknown } | undefined)?.id === 'string'
        ? (result.body.item as { id: string }).id
        : undefined;
    await createAuditLog({
      req,
      actor: auth.user,
      action: `union.cms.${resource}.${result.status === 201 ? 'create' : 'update'}`,
      targetType: `Union_${resource}`,
      targetId: itemId,
    });
  }

  return NextResponse.json(result.body, { status: result.status });
}

export async function PATCH(
  req: Request,
  context: { params: Promise<{ resource: string }> }
) {
  return POST(req, context);
}

export async function DELETE(
  req: Request,
  { params }: { params: Promise<{ resource: string }> }
) {
  const auth = await requireUnionCmsEditor(req);
  if (!auth.ok) return auth.response;

  const { resource } = await params;
  if (!isUnionCmsResource(resource)) {
    return NextResponse.json({ message: 'Unknown CMS resource' }, { status: 404 });
  }

  const { searchParams } = new URL(req.url);
  const id = searchParams.get('id')?.trim();
  if (!id) {
    return NextResponse.json({ message: 'Missing id query parameter' }, { status: 400 });
  }

  const result = await deleteUnionResource(resource, id);
  if (result.status < 400) {
    await createAuditLog({
      req,
      actor: auth.user,
      action: `union.cms.${resource}.delete`,
      targetType: `Union_${resource}`,
      targetId: id,
    });
  }

  return NextResponse.json(result.body, { status: result.status });
}
