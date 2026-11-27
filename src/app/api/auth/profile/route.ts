import { NextResponse } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/prisma';
import { getAuthUser } from '@/lib/auth';
import { StaffAvailabilityEnum } from '@/shared';

const UpdateProfileSchema = z
  .object({
    name: z.string().trim().min(2).max(100).optional(),
    availability: StaffAvailabilityEnum.optional(),
  })
  .strict();

export async function GET(req: Request) {
  const user = await getAuthUser(req);
  if (!user) {
    return NextResponse.json({ message: 'Unauthorized' }, { status: 401 });
  }

  try {
    const dbUser = await prisma.user.findUnique({
      where: { id: user.id },
      select: {
        id: true,
        email: true,
        name: true,
        role: true,
        departmentId: true,
        isManager: true,
        availability: true,
        specialty: true,
        department: { select: { id: true, name: true } },
      },
    });
    return NextResponse.json(dbUser ?? user);
  } catch {
    return NextResponse.json(user);
  }
}

export async function PATCH(req: Request) {
  const user = await getAuthUser(req);
  if (!user) {
    return NextResponse.json({ message: 'Unauthorized' }, { status: 401 });
  }

  try {
    const body = await req.json();
    const parsed = UpdateProfileSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { message: 'Validation failed', errors: parsed.error.errors },
        { status: 400 }
      );
    }

    if (parsed.data.availability !== undefined && user.role !== 'STAFF') {
      return NextResponse.json(
        { message: 'Only department staff can set shift availability.' },
        { status: 403 }
      );
    }

    if (Object.keys(parsed.data).length === 0) {
      return NextResponse.json(
        { message: 'No valid profile fields provided' },
        { status: 400 }
      );
    }

    const updatedUser = await prisma.user.update({
      where: { id: user.id },
      data: parsed.data,
      select: {
        id: true,
        email: true,
        name: true,
        role: true,
        departmentId: true,
        isManager: true,
        availability: true,
        specialty: true,
        department: true,
      },
    });

    return NextResponse.json(updatedUser);
  } catch {
    return NextResponse.json(
      { message: 'Failed to update profile' },
      { status: 500 }
    );
  }
}
