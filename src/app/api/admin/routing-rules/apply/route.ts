import { NextResponse } from 'next/server';
import { getAuthUser } from '@/lib/auth';
import { RoutingService } from '@/features/routing/services/routing.service';

export async function POST(req: Request) {
  const user = await getAuthUser(req);
  if (!user || user.role !== 'ADMIN') {
    return NextResponse.json({ message: 'Forbidden' }, { status: 403 });
  }

  try {
    const result = await RoutingService.applyRulesToUnassigned(user, req);
    return NextResponse.json(result);
  } catch (error) {
    console.error('Failed to auto-route unassigned issues:', error);
    return NextResponse.json(
      { message: 'Failed to apply auto-routing rules' },
      { status: 500 }
    );
  }
}
