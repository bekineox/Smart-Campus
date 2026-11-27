import { NextResponse } from 'next/server';
import { getAuthUser } from '@/lib/auth';
import { SlaPolicyService } from '@/features/routing/services/sla-policy.service';

export async function POST(req: Request) {
  const user = await getAuthUser(req);
  if (!user || user.role !== 'ADMIN') {
    return NextResponse.json({ message: 'Forbidden' }, { status: 403 });
  }

  try {
    const result = await SlaPolicyService.runWatchdogSweep(user, req);
    return NextResponse.json(result);
  } catch (error) {
    console.error('Failed to run SLA watchdog sweep:', error);
    return NextResponse.json({ message: 'Failed to run SLA watchdog sweep' }, { status: 500 });
  }
}
