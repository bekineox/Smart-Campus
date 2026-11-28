import { NextResponse } from 'next/server';
import { ZodError } from 'zod';
import { prisma } from '@/lib/prisma';
import { getAuthUser } from '@/lib/auth';
import { createAuditLog } from '@/lib/audit';
import { UpdateCampusAdvisorySchema } from '@/shared';

export async function PATCH(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const user = await getAuthUser(req);
  if (!user || user.role !== 'ADMIN') {
    return NextResponse.json({ message: 'Forbidden' }, { status: 403 });
  }

  const { id } = await params;

  try {
    const rawBody = await req.json().catch(() => null);
    if (!rawBody || typeof rawBody !== 'object') {
      return NextResponse.json({ message: 'Invalid JSON request body' }, { status: 400 });
    }

    const parsed = UpdateCampusAdvisorySchema.parse(rawBody);
    const existing = await prisma.campusAdvisory.findUnique({ where: { id } });
    if (!existing) {
      return NextResponse.json({ message: 'Advisory not found' }, { status: 404 });
    }

    const updated = await prisma.campusAdvisory.update({
      where: { id },
      data: {
        ...(parsed.isActive !== undefined ? { isActive: parsed.isActive } : {}),
        ...(parsed.pinBanner !== undefined ? { pinBanner: parsed.pinBanner } : {}),
        ...(parsed.expiresAt !== undefined
          ? { expiresAt: parsed.expiresAt ? new Date(parsed.expiresAt) : null }
          : {}),
      },
      include: {
        department: { select: { id: true, name: true } },
        createdBy: { select: { id: true, name: true, email: true } },
      },
    });

    await createAuditLog({
      req,
      actor: user,
      action: 'admin.advisory.update',
      targetType: 'CampusAdvisory',
      targetId: id,
      metadata: {
        title: existing.title,
        before: {
          isActive: existing.isActive,
          pinBanner: existing.pinBanner,
          expiresAt: existing.expiresAt ? existing.expiresAt.toISOString() : null,
        },
        after: {
          isActive: updated.isActive,
          pinBanner: updated.pinBanner,
          expiresAt: updated.expiresAt ? updated.expiresAt.toISOString() : null,
        },
      },
    });

    return NextResponse.json({ advisory: updated });
  } catch (error) {
    if (error instanceof ZodError) {
      const detail = error.errors[0]?.message;
      return NextResponse.json(
        { message: detail || 'Validation failed', errors: error.errors },
        { status: 400 }
      );
    }
    console.error('Failed to update advisory:', error);
    return NextResponse.json({ message: 'Failed to update advisory' }, { status: 500 });
  }
}

export async function DELETE(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const user = await getAuthUser(req);
  if (!user || user.role !== 'ADMIN') {
    return NextResponse.json({ message: 'Forbidden' }, { status: 403 });
  }

  const { id } = await params;

  try {
    const existing = await prisma.campusAdvisory.findUnique({ where: { id } });
    if (!existing) {
      return NextResponse.json({ message: 'Advisory not found' }, { status: 404 });
    }

    await prisma.campusAdvisory.delete({ where: { id } });

    await createAuditLog({
      req,
      actor: user,
      action: 'admin.advisory.delete',
      targetType: 'CampusAdvisory',
      targetId: id,
      metadata: {
        title: existing.title,
        audience: existing.audience,
        severity: existing.severity,
      },
    });

    return NextResponse.json({ deleted: true });
  } catch (error) {
    console.error('Failed to delete advisory:', error);
    return NextResponse.json({ message: 'Failed to delete advisory' }, { status: 500 });
  }
}
