import { NextResponse } from 'next/server';
import { ZodError } from 'zod';
import { getAuthUser } from '@/lib/auth';
import { hasPermission } from '@/lib/permissions';
import { UpdateSystemConfigSchema } from '@/shared';
import { SystemConfigService } from '@/features/admin/services/system-config.service';

export async function GET(req: Request) {
  const user = await getAuthUser(req);
  if (!user || !hasPermission(user.role, 'system:manage')) {
    return NextResponse.json({ message: 'Forbidden' }, { status: 403 });
  }

  try {
    const [config, diagnostics] = await Promise.all([
      SystemConfigService.getConfig(),
      SystemConfigService.getDiagnostics(),
    ]);

    return NextResponse.json(
      { config, diagnostics },
      { headers: { 'Cache-Control': 'no-store' } }
    );
  } catch (error) {
    console.error('Failed to load system settings:', error);
    return NextResponse.json(
      { message: 'Failed to load system configuration' },
      { status: 500 }
    );
  }
}

export async function PATCH(req: Request) {
  const user = await getAuthUser(req);
  if (!user || !hasPermission(user.role, 'system:manage')) {
    return NextResponse.json({ message: 'Forbidden' }, { status: 403 });
  }

  try {
    const rawBody = await req.json().catch(() => null);
    if (!rawBody || typeof rawBody !== 'object' || Array.isArray(rawBody)) {
      return NextResponse.json({ message: 'Invalid JSON request body' }, { status: 400 });
    }

    const validated = UpdateSystemConfigSchema.parse(rawBody);
    const config = await SystemConfigService.updateConfig(user, validated, req);
    const diagnostics = await SystemConfigService.getDiagnostics();

    return NextResponse.json({ config, diagnostics });
  } catch (error) {
    if (error instanceof ZodError) {
      return NextResponse.json(
        { message: error.errors[0]?.message || 'Validation failed', errors: error.errors },
        { status: 400 }
      );
    }
    console.error('Failed to update system configuration:', error);
    return NextResponse.json(
      { message: 'Failed to update system configuration' },
      { status: 500 }
    );
  }
}
