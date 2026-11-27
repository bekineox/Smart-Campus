import { NextResponse } from 'next/server';
import { ZodError } from 'zod';
import { getAuthUser } from '@/lib/auth';
import { createAuditLog } from '@/lib/audit';
import { UpdatePreventiveScheduleSchema } from '@/shared';
import {
  PreventiveService,
  PreventiveServiceError,
} from '@/features/preventive/services/preventive.service';

export async function PATCH(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const user = await getAuthUser(req);
  if (!user) {
    return NextResponse.json({ message: 'Unauthorized' }, { status: 401 });
  }

  try {
    const { id } = await params;
    const body = await req.json();
    const validated = UpdatePreventiveScheduleSchema.parse(body);
    const updated = await PreventiveService.updateSchedule(user, id, validated);

    await createAuditLog({
      req,
      actor: user,
      action: 'preventive.schedule.update',
      targetType: 'PreventiveSchedule',
      targetId: id,
      metadata: { title: updated.title, after: validated },
    });

    return NextResponse.json(updated);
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
    console.error('Failed to update preventive schedule:', error);
    return NextResponse.json(
      { message: 'Failed to update preventive schedule' },
      { status: 500 }
    );
  }
}

export async function DELETE(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const user = await getAuthUser(req);
  if (!user) {
    return NextResponse.json({ message: 'Unauthorized' }, { status: 401 });
  }

  try {
    const { id } = await params;
    const result = await PreventiveService.deleteSchedule(user, id);

    await createAuditLog({
      req,
      actor: user,
      action: 'preventive.schedule.delete',
      targetType: 'PreventiveSchedule',
      targetId: id,
    });

    return NextResponse.json(result);
  } catch (error) {
    if (error instanceof PreventiveServiceError) {
      return NextResponse.json({ message: error.message }, { status: error.status });
    }
    console.error('Failed to delete preventive schedule:', error);
    return NextResponse.json(
      { message: 'Failed to delete preventive schedule' },
      { status: 500 }
    );
  }
}
