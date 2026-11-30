import { NextResponse } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/prisma';
import { getAuthUser } from '@/lib/auth';
import {
  normalizeStaffSpecialty,
  NotificationPreferencesSchema,
  SavedCampusZonesSchema,
  StaffAvailabilityEnum,
  StaffSpecialtySchema,
} from '@/shared';
import {
  getStudentSavedZones,
  setStudentSavedZones,
} from '@/features/issues/services/building-watch.service';
import {
  getStudentNotificationPreferences,
  setStudentNotificationPreferences,
} from '@/features/notifications/services/notification-preferences.service';
import { hasUserConfiguredPassword } from '@/lib/password-reset';

const UpdateProfileSchema = z
  .object({
    name: z.string().trim().min(2).max(100).optional(),
    availability: StaffAvailabilityEnum.optional(),
    specialty: StaffSpecialtySchema,
    savedZones: SavedCampusZonesSchema.optional(),
    notificationPreferences: NotificationPreferencesSchema.partial().optional(),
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
    const hasPassword = await hasUserConfiguredPassword(user.id);
    if (baseUser.role === 'STUDENT') {
      const [savedZones, notificationPreferences] = await Promise.all([
        getStudentSavedZones(user.id),
        getStudentNotificationPreferences(user.id),
      ]);
      return NextResponse.json({
        ...baseUser,
        hasPassword,
        savedZones,
        notificationPreferences,
      });
    }
    return NextResponse.json({ ...baseUser, hasPassword });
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

    if (parsed.data.specialty !== undefined && user.role !== 'STAFF') {
      return NextResponse.json(
        { message: 'Only department staff can set trade specialties.' },
        { status: 403 }
      );
    }

    if (parsed.data.savedZones !== undefined && user.role !== 'STUDENT') {
      return NextResponse.json(
        { message: 'Saved campus zones are only supported for student profiles.' },
        { status: 403 }
      );
    }

    if (parsed.data.notificationPreferences !== undefined && user.role !== 'STUDENT') {
      return NextResponse.json(
        { message: 'Notification preferences are only supported for student profiles.' },
        { status: 403 }
      );
    }

    const { savedZones, notificationPreferences, specialty, ...restFields } = parsed.data;
    const normalizedSpecialty = normalizeStaffSpecialty(specialty);
    const userFields = {
      ...restFields,
      ...(normalizedSpecialty !== undefined ? { specialty: normalizedSpecialty } : {}),
    };

    if (
      Object.keys(userFields).length === 0 &&
      savedZones === undefined &&
      notificationPreferences === undefined
    ) {
      return NextResponse.json(
        { message: 'No valid profile fields provided' },
        { status: 400 }
      );
    }

    let nextSavedZones: string[] | undefined;
    if (savedZones !== undefined) {
      nextSavedZones = await setStudentSavedZones(user, savedZones, req);
    }

    let nextNotificationPreferences;
    if (notificationPreferences !== undefined) {
      nextNotificationPreferences = await setStudentNotificationPreferences(
        user,
        notificationPreferences,
        req
      );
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
      const [resolvedZones, resolvedPrefs] = await Promise.all([
        nextSavedZones !== undefined ? Promise.resolve(nextSavedZones) : getStudentSavedZones(user.id),
        nextNotificationPreferences !== undefined
          ? Promise.resolve(nextNotificationPreferences)
          : getStudentNotificationPreferences(user.id),
      ]);
      return NextResponse.json({
        ...(updatedUser ?? user),
        savedZones: resolvedZones,
        notificationPreferences: resolvedPrefs,
      });
    }

    return NextResponse.json(updatedUser);
  } catch {
    return NextResponse.json(
      { message: 'Failed to update profile' },
      { status: 500 }
    );
  }
}
