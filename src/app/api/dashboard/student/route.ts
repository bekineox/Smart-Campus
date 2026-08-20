import { NextResponse } from 'next/server';
import { getAuthUser } from '@/lib/auth';
import { DashboardService } from '@/lib/services/dashboard.service';

export async function GET(req: Request) {
  const user = await getAuthUser(req);
  
  if (!user) {
    return NextResponse.json({ message: 'Unauthorized' }, { status: 401 });
  }

  try {
    const data = await DashboardService.getStudentOverview(user.id);
    return NextResponse.json(data);
  } catch (error) {
    if (error instanceof Error) {
      return NextResponse.json({ message: error.message || 'Internal Server Error' }, { status: 500 });
    }
    return NextResponse.json({ message: 'Internal Server Error' }, { status: 500 });
  }
}
