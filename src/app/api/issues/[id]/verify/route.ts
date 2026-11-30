import { NextResponse } from 'next/server';
import { ZodError } from 'zod';
import { prisma } from '@/lib/prisma';
import { getAuthUser } from '@/lib/auth';
import { createAuditLog } from '@/lib/audit';
import {
  createNotification,
  notifyAdmins,
  notifyDepartmentManagers,
} from '@/features/notifications/services/notification.service';
import { VerifyIssueSchema } from '@/shared';

async function notifyVerificationStakeholders(
  issue: {
    id: string;
    assignedStaffId: string | null;
    assignedDepartmentId: string | null;
    helpers?: Array<{ userId: string }>;
  },
  actorId: string,
  message: string
) {
  const tasks: Array<Promise<unknown>> = [];
  const notifiedUserIds = new Set<string>([actorId]);

  if (issue.assignedStaffId && !notifiedUserIds.has(issue.assignedStaffId)) {
    notifiedUserIds.add(issue.assignedStaffId);
    tasks.push(createNotification(issue.assignedStaffId, message, issue.id));
  }

  for (const helper of issue.helpers ?? []) {
    if (helper.userId && !notifiedUserIds.has(helper.userId)) {
      notifiedUserIds.add(helper.userId);
      tasks.push(createNotification(helper.userId, message, issue.id));
    }
  }

  if (issue.assignedDepartmentId && typeof notifyDepartmentManagers === 'function') {
    tasks.push(notifyDepartmentManagers(issue.assignedDepartmentId, message, issue.id));
  }

  if (
    !issue.assignedStaffId &&
    !issue.assignedDepartmentId &&
    typeof notifyAdmins === 'function'
  ) {
    tasks.push(notifyAdmins(message, issue.id));
  }

  if (tasks.length > 0) {
    await Promise.allSettled(tasks);
  }
}

export async function POST(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const user = await getAuthUser(req);
  if (!user || user.role !== 'STUDENT') {
    return NextResponse.json({ message: 'Forbidden: Student only action' }, { status: 403 });
  }

  const { id } = await params;

  const issue = await prisma.issue.findUnique({
    where: { id },
    include: {
      author: true,
      helpers: { select: { userId: true } },
    },
  });

  if (!issue) {
    return NextResponse.json({ message: `Issue with ID ${id} not found` }, { status: 404 });
  }

  if (issue.authorId !== user.id) {
    return NextResponse.json({ message: 'Only the original reporter can verify resolution.' }, { status: 403 });
  }

  if (issue.status !== 'VERIFICATION') {
    return NextResponse.json({ message: 'Issue is not in VERIFICATION state.' }, { status: 400 });
  }

  let rawBody: unknown;
  try {
    rawBody = await req.json();
  } catch {
    return NextResponse.json({ message: 'Invalid JSON request body' }, { status: 400 });
  }

  try {
    const parsed = VerifyIssueSchema.parse(rawBody);
    const { resolved, rating, feedback, reason } = parsed;

    if (resolved) {
      const normalizedRating = rating ?? undefined;
      const normalizedFeedback =
        feedback !== undefined && feedback !== null ? feedback : undefined;

      const updated = await prisma.issue.update({
        where: { id },
        data: {
          status: 'RESOLVED',
          rating: normalizedRating,
          resolutionFeedback: normalizedFeedback,
        },
      });

      await createAuditLog({
        req,
        actor: user,
        action: 'student.issue.verification_approved',
        targetType: 'Issue',
        targetId: id,
        metadata: {
          title: issue.title,
          rating: normalizedRating ?? null,
          assignedStaffId: issue.assignedStaffId,
          assignedDepartmentId: issue.assignedDepartmentId,
        },
      });

      const ratingSuffix = normalizedRating ? ` (${normalizedRating}/5 rating)` : '';
      await notifyVerificationStakeholders(
        {
          id,
          assignedStaffId: issue.assignedStaffId,
          assignedDepartmentId: issue.assignedDepartmentId,
          helpers: issue.helpers,
        },
        user.id,
        `Student verified resolution for "${issue.title}"${ratingSuffix}.`
      );

      return NextResponse.json(updated);
    }

    const cleanReason = reason!.trim();

    const updated = await prisma.issue.update({
      where: { id },
      data: { status: 'IN_PROGRESS' },
    });

    const commentClient = (
      prisma as unknown as {
        comment?: {
          create?: (args: {
            data: {
              issueId: string;
              authorId: string;
              isInternal: boolean;
              content: string;
            };
          }) => Promise<unknown>;
        };
      }
    ).comment;

    if (commentClient?.create) {
      await commentClient.create({
        data: {
          issueId: id,
          authorId: user.id,
          isInternal: false,
          content: `[Verification Reopened] ${cleanReason}`,
        },
      });
    }

    await createAuditLog({
      req,
      actor: user,
      action: 'student.issue.verification_disputed',
      targetType: 'Issue',
      targetId: id,
      metadata: {
        title: issue.title,
        reason: cleanReason,
        assignedStaffId: issue.assignedStaffId,
        assignedDepartmentId: issue.assignedDepartmentId,
      },
    });

    await notifyVerificationStakeholders(
      {
        id,
        assignedStaffId: issue.assignedStaffId,
        assignedDepartmentId: issue.assignedDepartmentId,
        helpers: issue.helpers,
      },
      user.id,
      `Verification disputed: "${issue.title}" was reopened by the reporter (${cleanReason}).`
    );

    return NextResponse.json(updated);
  } catch (error) {
    if (error instanceof ZodError) {
      const detail = error.errors[0]?.message;
      return NextResponse.json(
        { message: detail || 'Validation failed', errors: error.errors },
        { status: 400 }
      );
    }
    return NextResponse.json({ message: 'Failed to verify issue' }, { status: 500 });
  }
}
