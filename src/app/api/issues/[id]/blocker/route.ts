import { NextResponse } from 'next/server';
import { ZodError } from 'zod';
import { getAuthUser } from '@/lib/auth';
import { SetIssueBlockerSchema } from '@/shared';
import {
  setIssueBlocker,
  WorkBlockerError,
} from '@/features/issues/services/work-blocker.service';

export async function PATCH(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const user = await getAuthUser(req);
  if (!user || (user.role !== 'STAFF' && user.role !== 'ADMIN')) {
    return NextResponse.json({ message: 'Forbidden' }, { status: 403 });
  }

  const { id } = await params;

  try {
    const body = await req.json();
    const validated = SetIssueBlockerSchema.parse(body);
    const blocker = await setIssueBlocker(id, validated, user, req);
    return NextResponse.json({ blocker });
  } catch (error) {
    if (error instanceof ZodError) {
      return NextResponse.json(
        { message: 'Validation failed', errors: error.errors },
        { status: 400 }
      );
    }
    if (error instanceof WorkBlockerError) {
      return NextResponse.json(
        { message: error.message },
        { status: error.status }
      );
    }
    console.error('Failed to update work blocker:', error);
    return NextResponse.json(
      { message: 'Failed to update work blocker' },
      { status: 500 }
    );
  }
}

export async function DELETE(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const user = await getAuthUser(req);
  if (!user || (user.role !== 'STAFF' && user.role !== 'ADMIN')) {
    return NextResponse.json({ message: 'Forbidden' }, { status: 403 });
  }

  const { id } = await params;

  try {
    const blocker = await setIssueBlocker(id, { reason: null, etaNote: null }, user, req);
    return NextResponse.json({ blocker });
  } catch (error) {
    if (error instanceof WorkBlockerError) {
      return NextResponse.json(
        { message: error.message },
        { status: error.status }
      );
    }
    console.error('Failed to clear work blocker:', error);
    return NextResponse.json(
      { message: 'Failed to clear work blocker' },
      { status: 500 }
    );
  }
}
