import { NextResponse } from 'next/server';
import { ZodError } from 'zod';
import { getAuthUser } from '@/lib/auth';
import { CreatePreventiveScheduleSchema } from '@/shared';
import {
  PreventiveService,
  PreventiveServiceError,
} from '@/features/preventive/services/preventive.service';

export async function GET(req: Request) {
  const user = await getAuthUser(req);
  if (!user) {
    return NextResponse.json({ message: 'Unauthorized' }, { status: 401 });
  }

  try {
    const { searchParams } = new URL(req.url);
    const windowDaysRaw = Number(searchParams.get('windowDays') ?? '30');
    const windowDays = Number.isFinite(windowDaysRaw) ? windowDaysRaw : 30;
    const overview = await PreventiveService.getOverviewForUser(user, windowDays);
    return NextResponse.json(overview);
  } catch (error) {
    if (error instanceof PreventiveServiceError) {
      return NextResponse.json({ message: error.message }, { status: error.status });
    }
    console.error('Failed to load preventive overview:', error);
    return NextResponse.json(
      { message: 'Failed to load preventive maintenance data' },
      { status: 500 }
    );
  }
}

export async function POST(req: Request) {
  const user = await getAuthUser(req);
  if (!user) {
    return NextResponse.json({ message: 'Unauthorized' }, { status: 401 });
  }

  try {
    const body = await req.json();
    const validated = CreatePreventiveScheduleSchema.parse(body);
    const result = await PreventiveService.createOrUpdateSchedule(user, validated);
    return NextResponse.json(result, { status: 201 });
  } catch (error) {
    if (error instanceof ZodError) {
      return NextResponse.json(
        { message: 'Validation failed', errors: error.errors },
        { status: 400 }
      );
    }
    if (error instanceof PreventiveServiceError) {
      return NextResponse.json({ message: error.message }, { status: error.status });
    }
    console.error('Failed to create preventive schedule:', error);
    return NextResponse.json(
      { message: 'Failed to create preventive schedule' },
      { status: 500 }
    );
  }
}
