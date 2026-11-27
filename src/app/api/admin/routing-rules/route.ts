import { NextResponse } from 'next/server';
import { ZodError } from 'zod';
import { getAuthUser } from '@/lib/auth';
import { UpsertRoutingRuleSchema } from '@/shared';
import { RoutingService } from '@/features/routing/services/routing.service';

export async function GET(req: Request) {
  const user = await getAuthUser(req);
  if (!user || user.role !== 'ADMIN') {
    return NextResponse.json({ message: 'Forbidden' }, { status: 403 });
  }

  try {
    const data = await RoutingService.listRulesWithDepartments();
    return NextResponse.json(data);
  } catch (error) {
    console.error('Failed to fetch routing rules:', error);
    return NextResponse.json(
      { message: 'Failed to load category routing rules' },
      { status: 500 }
    );
  }
}

export async function PUT(req: Request) {
  const user = await getAuthUser(req);
  if (!user || user.role !== 'ADMIN') {
    return NextResponse.json({ message: 'Forbidden' }, { status: 403 });
  }

  try {
    const body = await req.json();
    const validated = UpsertRoutingRuleSchema.parse(body);
    const saved = await RoutingService.upsertRule(user, validated, req);
    return NextResponse.json(saved);
  } catch (error) {
    if (error instanceof ZodError) {
      return NextResponse.json(
        { message: 'Validation failed', errors: error.errors },
        { status: 400 }
      );
    }
    if (error instanceof Error && error.message.includes('operational')) {
      return NextResponse.json({ message: error.message }, { status: 400 });
    }
    console.error('Failed to save routing rule:', error);
    return NextResponse.json(
      { message: 'Failed to save routing rule' },
      { status: 500 }
    );
  }
}
