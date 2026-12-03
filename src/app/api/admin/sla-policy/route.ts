import { NextResponse } from 'next/server';
import { ZodError } from 'zod';
import { getAuthUser } from '@/lib/auth';
import { hasPermission } from '@/lib/permissions';
import { UpdateSlaPolicySchema } from '@/shared';
import { SlaPolicyService } from '@/features/routing/services/sla-policy.service';

export async function GET(req: Request) {
  const user = await getAuthUser(req);
  if (!user || !hasPermission(user.role, 'sla:manage')) {
    return NextResponse.json({ message: 'Forbidden' }, { status: 403 });
  }

  try {
    const policy = await SlaPolicyService.getPolicy();
    return NextResponse.json(policy);
  } catch (error) {
    console.error('Failed to fetch SLA policy:', error);
    return NextResponse.json({ message: 'Failed to load SLA policy' }, { status: 500 });
  }
}

export async function PUT(req: Request) {
  const user = await getAuthUser(req);
  if (!user || !hasPermission(user.role, 'sla:manage')) {
    return NextResponse.json({ message: 'Forbidden' }, { status: 403 });
  }

  try {
    const rawBody = await req.json().catch(() => null);
    if (!rawBody || typeof rawBody !== 'object') {
      return NextResponse.json({ message: 'Invalid JSON request body' }, { status: 400 });
    }

    const validated = UpdateSlaPolicySchema.parse(rawBody);
    const saved = await SlaPolicyService.updatePolicy(user, validated, req);
    return NextResponse.json(saved);
  } catch (error) {
    if (error instanceof ZodError) {
      return NextResponse.json(
        { message: error.errors[0]?.message || 'Validation failed', errors: error.errors },
        { status: 400 }
      );
    }
    console.error('Failed to update SLA policy:', error);
    return NextResponse.json({ message: 'Failed to save SLA policy' }, { status: 500 });
  }
}
