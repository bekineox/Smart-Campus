import { NextResponse } from 'next/server';
import { getAuthUser } from '@/lib/auth';
import { DashboardService } from '@/features/dashboard/services/dashboard.service';
import {
  isAnalyticsRange,
  type AnalyticsRange,
} from '@/features/dashboard/utils/department-scorecard';

export async function GET(req: Request) {
  const user = await getAuthUser(req);

  if (!user || user.role !== 'ADMIN') {
    return NextResponse.json({ message: 'Forbidden' }, { status: 403 });
  }

  try {
    const rawRange = new URL(req.url).searchParams.get('range');
    let range: AnalyticsRange = 'all';
    if (rawRange) {
      if (!isAnalyticsRange(rawRange)) {
        return NextResponse.json(
          { message: 'Invalid analytics range. Use 7d, 30d, 90d, or all.' },
          { status: 400 }
        );
      }
      range = rawRange;
    }

    const data = await DashboardService.getAdminOverview(range);
    return NextResponse.json(data);
  } catch (error) {
    if (error instanceof Error) {
      return NextResponse.json({ message: 'Internal Server Error' }, { status: 500 });
    }
    return NextResponse.json({ message: 'Internal Server Error' }, { status: 500 });
  }
}
