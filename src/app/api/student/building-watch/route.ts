import { NextResponse } from 'next/server';
import { ZodError, z } from 'zod';
import { getAuthUser } from '@/lib/auth';
import { SavedCampusZonesSchema } from '@/shared';
import {
  getStudentBuildingWatch,
  setStudentSavedZones,
} from '@/features/issues/services/building-watch.service';

const UpdateZonesBodySchema = z.object({
  savedZones: SavedCampusZonesSchema,
});

export async function GET(req: Request) {
  const user = await getAuthUser(req);
  if (!user) {
    return NextResponse.json({ message: 'Unauthorized' }, { status: 401 });
  }
  if (user.role !== 'STUDENT') {
    return NextResponse.json(
      { message: 'Only students can view Building Watch.' },
      { status: 403 }
    );
  }

  try {
    const data = await getStudentBuildingWatch(user);
    return NextResponse.json(data);
  } catch (error) {
    console.error('Failed to load student building watch:', error);
    return NextResponse.json(
      { message: 'Failed to load building watch' },
      { status: 500 }
    );
  }
}

export async function PUT(req: Request) {
  const user = await getAuthUser(req);
  if (!user) {
    return NextResponse.json({ message: 'Unauthorized' }, { status: 401 });
  }
  if (user.role !== 'STUDENT') {
    return NextResponse.json(
      { message: 'Only students can update saved campus zones.' },
      { status: 403 }
    );
  }

  try {
    const body = await req.json();
    const { savedZones } = UpdateZonesBodySchema.parse(body);
    const saved = await setStudentSavedZones(user, savedZones, req);
    const data = await getStudentBuildingWatch(user, saved);
    return NextResponse.json(data);
  } catch (error) {
    if (error instanceof ZodError) {
      return NextResponse.json(
        { message: 'Validation failed', errors: error.errors },
        { status: 400 }
      );
    }
    console.error('Failed to save campus zones:', error);
    return NextResponse.json(
      { message: 'Failed to save campus zones' },
      { status: 500 }
    );
  }
}
