import { NextResponse } from 'next/server';
import { getAuthUser } from '@/lib/auth';
import { createAuditLog } from '@/lib/audit';
import {
  PreventiveService,
  PreventiveServiceError,
} from '@/features/preventive/services/preventive.service';

export async function POST(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const user = await getAuthUser(req);
  if (!user) {
    return NextResponse.json({ message: 'Unauthorized' }, { status: 401 });
  }

  try {
    const { id } = await params;
    const result = await PreventiveService.triggerScheduleRun(user, id);

    await createAuditLog({
      req,
      actor: user,
      action: 'preventive.schedule.run',
      targetType: 'PreventiveSchedule',
      targetId: id,
      metadata: {
        title: result.schedule.title,
        generatedIssueId: result.issue.id,
        assignedStaffId: result.issue.assignedStaffId,
      },
    });

    return NextResponse.json(result, { status: 201 });
  } catch (error) {
    if (error instanceof PreventiveServiceError) {
      return NextResponse.json({ message: error.message }, { status: error.status });
    }
    console.error('Failed to run preventive checkup:', error);
    return NextResponse.json(
      { message: 'Failed to trigger preventive checkup' },
      { status: 500 }
    );
  }
}
