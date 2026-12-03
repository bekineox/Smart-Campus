import { NextResponse } from 'next/server';
import { ZodError } from 'zod';
import { getAuthUser } from '@/lib/auth';
import { hasPermission } from '@/lib/permissions';
import { IssueCategoryEnum, UpsertRoutingRuleSchema } from '@/shared';
import { RoutingService } from '@/features/routing/services/routing.service';

export async function GET(req: Request) {
  const user = await getAuthUser(req);
  if (!user || !hasPermission(user.role, 'routing:manage')) {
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
  if (!user || !hasPermission(user.role, 'routing:manage')) {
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

export async function DELETE(req: Request) {
  const user = await getAuthUser(req);
  if (!user || !hasPermission(user.role, 'routing:manage')) {
    return NextResponse.json({ message: 'Forbidden' }, { status: 403 });
  }

  try {
    const queryCategory = new URL(req.url).searchParams.get('category');
    let rawCategory = queryCategory;
    if (!rawCategory) {
      const body = await req.json().catch(() => null);
      if (body && typeof body === 'object' && 'category' in body) {
        rawCategory = String((body as { category?: unknown }).category ?? '');
      }
    }

    const category = IssueCategoryEnum.parse(rawCategory);
    const result = await RoutingService.deleteRule(user, category, req);
    if (result.notFound) {
      return NextResponse.json(
        { message: 'No custom routing rule exists for this category.' },
        { status: 404 }
      );
    }

    return NextResponse.json({ deleted: true, category: result.category });
  } catch (error) {
    if (error instanceof ZodError) {
      return NextResponse.json(
        { message: error.errors[0]?.message || 'Invalid category', errors: error.errors },
        { status: 400 }
      );
    }
    console.error('Failed to delete routing rule:', error);
    return NextResponse.json(
      { message: 'Failed to remove routing rule' },
      { status: 500 }
    );
  }
}
