import { NextResponse } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/prisma';
import { getAuthUser } from '@/lib/auth';
import { SavedCampusZonesSchema, StaffAvailabilityEnum } from '@/shared';
import {
  getStudentSavedZones,
  setStudentSavedZones,
} from '@/features/issues/services/building-watch.service';

const UpdateProfileSchema = z
  .object({
    name: z.string().trim().min(2).max(100).optional(),
    availability: StaffAvailabilityEnum.optional(),
    savedZones: SavedCampusZonesSchema.optional(),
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
    const baseUser = dbUser ?? user;
    if (baseUser.role === 'STUDENT') {
      const savedZones = await getStudentSavedZones(user.id);
      return NextResponse.json({ ...baseUser, savedZones });
    }
    return NextResponse.json(baseUser);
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

    if (parsed.data.savedZones !== undefined && user.role !== 'STUDENT') {
      return NextResponse.json(
        { message: 'Saved campus zones are only supported for student profiles.' },
        { status: 403 }
      );
    }

    const { savedZones, ...userFields } = parsed.data;

    if (Object.keys(userFields).length === 0 && savedZones === undefined) {
      return NextResponse.json(
        { message: 'No valid profile fields provided' },
        { status: 400 }
      );
    }

    let nextSavedZones: string[] | undefined;
    if (savedZones !== undefined) {
      nextSavedZones = await setStudentSavedZones(user, savedZones, req);
    }

    const updatedUser =
      Object.keys(userFields).length > 0
        ? await prisma.user.update({
            where: { id: user.id },
            data: userFields,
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
          })
        : await prisma.user.findUnique({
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
              department: true,
            },
          });

    if (user.role === 'STUDENT') {
      const resolvedZones =
        nextSavedZones ?? (await getStudentSavedZones(user.id));
      return NextResponse.json({ ...(updatedUser ?? user), savedZones: resolvedZones });
    }

    return NextResponse.json(updatedUser);
  } catch {
    return NextResponse.json(
      { message: 'Failed to update profile' },
      { status: 500 }
    );
  }
}
