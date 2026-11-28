import { NextResponse } from 'next/server';
import { getAuthUser } from '@/lib/auth';
import { DashboardService } from '@/features/dashboard/services/dashboard.service';
import { PreventiveService } from '@/features/preventive/services/preventive.service';

export async function GET(req: Request) {
  const user = await getAuthUser(req);
  
  if (!user) {
    return NextResponse.json({ message: 'Unauthorized' }, { status: 401 });
  }
  
  if (user.role !== 'STAFF' && user.role !== 'ADMIN') {
    return NextResponse.json({ message: 'Forbidden' }, { status: 403 });
  }

  try {
    await PreventiveService.runDueSchedules({
      departmentId: user.role === 'STAFF' ? user.departmentId ?? undefined : undefined,
      fallbackActorId: user.id,
      limit: 10,
    }).catch(() => null);

    const data = await DashboardService.getDepartmentOverview(user);
    return NextResponse.json(data);
  } catch (error) {
    if (error instanceof Error) {
      if (error.message === 'Forbidden') {
        return NextResponse.json({ message: 'Forbidden' }, { status: 403 });
      }
      return NextResponse.json({ message: 'Internal Server Error' }, { status: 500 });
    }
    return NextResponse.json({ message: 'Internal Server Error' }, { status: 500 });
  }
}
