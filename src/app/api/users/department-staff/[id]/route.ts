import { NextResponse } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/prisma';
import { getAuthUser } from '@/lib/auth';
import { createAuditLog } from '@/lib/audit';
import { StaffAvailabilityEnum } from '@/shared';

const UpdateStaffDispatchProfileSchema = z
  .object({
    availability: StaffAvailabilityEnum.optional(),
    specialty: z.string().trim().max(80).nullable().optional(),
  })
  .strict();

export async function PATCH(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const user = await getAuthUser(req);
  if (!user || (user.role !== 'ADMIN' && (user.role !== 'STAFF' || !user.isManager))) {
    return NextResponse.json({ message: 'Forbidden' }, { status: 403 });
  }

  const { id } = await params;

  try {
    const body = await req.json();
    const parsed = UpdateStaffDispatchProfileSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { message: 'Validation failed', errors: parsed.error.errors },
        { status: 400 }
      );
    }

    if (Object.keys(parsed.data).length === 0) {
      return NextResponse.json(
        { message: 'Provide availability or specialty to update.' },
        { status: 400 }
      );
    }

    const target = await prisma.user.findUnique({
      where: { id },
      select: { id: true, name: true, role: true, departmentId: true, availability: true, specialty: true },
    });

    if (!target) {
      return NextResponse.json({ message: 'Technician not found' }, { status: 404 });
    }

    if (target.role !== 'STAFF') {
      return NextResponse.json(
        { message: 'Dispatch attributes can only be set on staff accounts.' },
        { status: 400 }
      );
    }

    if (user.role === 'STAFF' && (!user.departmentId || target.departmentId !== user.departmentId)) {
      return NextResponse.json(
        { message: 'You can only manage technicians inside your own department.' },
        { status: 403 }
      );
    }

    const normalizedSpecialty =
      parsed.data.specialty !== undefined
        ? parsed.data.specialty?.trim() || null
        : undefined;

    const updated = await prisma.user.update({
      where: { id },
      data: {
        ...(parsed.data.availability !== undefined
          ? { availability: parsed.data.availability }
          : {}),
        ...(normalizedSpecialty !== undefined ? { specialty: normalizedSpecialty } : {}),
      },
      select: {
        id: true,
        name: true,
        email: true,
        availability: true,
        specialty: true,
      },
    });

    await createAuditLog({
      req,
      actor: user,
      action: 'staff.dispatch_profile.update',
      targetType: 'User',
      targetId: id,
      metadata: {
        name: target.name,
        before: { availability: target.availability, specialty: target.specialty },
        after: { availability: updated.availability, specialty: updated.specialty },
      },
    });

    return NextResponse.json(updated);
  } catch (error) {
    console.error('Update department staff error:', error);
    return NextResponse.json(
      { message: 'Failed to update technician dispatch profile' },
      { status: 500 }
    );
  }
}
