import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getAuthUser, type AuthenticatedUser } from '@/lib/auth';
import { PreventiveService } from '@/features/preventive/services/preventive.service';
import { SlaPolicyService } from '@/features/routing/services/sla-policy.service';

export const dynamic = 'force-dynamic';
export const maxDuration = 60;

async function authorizeMaintenanceRun(req: Request): Promise<AuthenticatedUser | null> {
  const cronSecret = process.env.CRON_SECRET?.trim();
  const authHeader = req.headers.get('authorization')?.trim();

  if (cronSecret && authHeader === `Bearer ${cronSecret}`) {
    const adminActor = await prisma.user.findFirst({
      where: { role: 'ADMIN', isActive: true },
      select: { id: true, email: true, name: true, role: true },
      orderBy: { createdAt: 'asc' },
    });

    if (adminActor) {
      return {
        id: adminActor.id,
        email: adminActor.email,
        name: adminActor.name,
        role: 'ADMIN',
      };
    }

    return {
      id: 'cron-system',
      email: 'cron@smart-campus.local',
      name: 'Scheduled Maintenance Cron',
      role: 'ADMIN',
    };
  }

  const user = await getAuthUser(req);
  if (user && user.role === 'ADMIN') {
    return user;
  }

  return null;
}

async function handleCronExecution(req: Request) {
  const actor = await authorizeMaintenanceRun(req);
  if (!actor) {
    return NextResponse.json({ message: 'Unauthorized' }, { status: 401 });
  }

  try {
    const [preventive, sla] = await Promise.all([
      PreventiveService.runDueSchedules({
        fallbackActorId: actor.id === 'cron-system' ? undefined : actor.id,
        limit: 30,
      }),
      SlaPolicyService.runWatchdogSweep(actor, req),
    ]);

    return NextResponse.json({
      ok: true,
      ranAt: new Date().toISOString(),
      preventive,
      sla,
    });
  } catch (error) {
    console.error('Scheduled maintenance sweep failed:', error);
    return NextResponse.json(
      { message: 'Scheduled maintenance sweep failed' },
      { status: 500 }
    );
  }
}

export async function GET(req: Request) {
  return handleCronExecution(req);
}

export async function POST(req: Request) {
  return handleCronExecution(req);
}
