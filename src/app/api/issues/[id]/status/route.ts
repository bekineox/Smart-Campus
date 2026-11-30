import { NextResponse } from 'next/server';
import { ZodError } from 'zod';
import { prisma } from '@/lib/prisma';
import { getAuthUser } from '@/lib/auth';
import { UpdateIssueStatusSchema } from '@/shared';
import { createNotification } from '@/features/notifications/services/notification.service';
import { createAuditLog } from '@/lib/audit';
import {
  canExecuteIssueWork,
  canUpdateIssue,
  getIssueExecuteForbiddenMessage,
  getIssueUpdateForbiddenMessage,
} from '@/features/issues/utils/issue-permissions';
import { clearBlockerOnTerminalTransition } from '@/features/issues/services/work-blocker.service';
import {
  formatDiagnosticWorkLog,
  hasDiagnosticContent,
} from '@/features/issues/utils/canned-updates';
import { Prisma, IssueStatus } from '@prisma/client';

export async function PATCH(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const user = await getAuthUser(req);
  if (!user || (user.role !== 'STAFF' && user.role !== 'ADMIN')) {
    return NextResponse.json({ message: 'Forbidden' }, { status: 403 });
  }

  const { id } = await params;

  try {
    const body = await req.json();
    const parsed = UpdateIssueStatusSchema.parse(body);
    const newStatus = parsed.status;
    const diagnosticSummary = parsed.diagnosticSummary ?? null;
    const rejectionReason = parsed.rejectionReason?.trim() || null;

    const issue = await prisma.issue.findUnique({
      where: { id },
      include: { helpers: { select: { userId: true } } },
    });
    if (!issue) {
      return NextResponse.json({ message: `Issue with ID ${id} not found` }, { status: 404 });
    }

    if (!canExecuteIssueWork(user, issue)) {
      return NextResponse.json({ message: getIssueExecuteForbiddenMessage(user) }, { status: 403 });
    }

    if (newStatus === 'REJECTED') {
      if (!canUpdateIssue(user, issue)) {
        return NextResponse.json({ message: getIssueUpdateForbiddenMessage(user) }, { status: 403 });
      }
      if (issue.status === 'RESOLVED' || issue.status === 'VERIFICATION') {
        return NextResponse.json(
          { message: 'Resolved or verification-stage tickets cannot be rejected.' },
          { status: 400 }
        );
      }
    }

    if (newStatus === 'VERIFICATION' && !issue.afterImageUrl) {
      return NextResponse.json({ message: 'An after photo is required before marking issue for verification.' }, { status: 400 });
    }

    const updateData: Prisma.IssueUpdateInput = { status: newStatus as IssueStatus };

    const updated = await prisma.issue.update({
      where: { id },
      data: updateData,
    });

    if (
      newStatus === 'VERIFICATION' &&
      diagnosticSummary &&
      hasDiagnosticContent(diagnosticSummary)
    ) {
      await prisma.comment.create({
        data: {
          issueId: id,
          authorId: user.id,
          isInternal: true,
          content: formatDiagnosticWorkLog(diagnosticSummary),
        },
      });
    } else if (newStatus === 'REJECTED' && rejectionReason) {
      await prisma.comment.create({
        data: {
          issueId: id,
          authorId: user.id,
          isInternal: false,
          content: `[Ticket Rejected] ${rejectionReason}`,
        },
      });
    }

    await clearBlockerOnTerminalTransition(id, newStatus, issue.title, user, req);

    if (newStatus === 'VERIFICATION') {
      await createNotification(
        issue.authorId,
        'Your report has been marked as fixed. Please verify.',
        id
      );
    } else if (newStatus === 'IN_PROGRESS') {
      await createNotification(
        issue.authorId,
        'Your report is now in progress.',
        id
      );
    } else if (newStatus === 'REJECTED') {
      const reasonSuffix = rejectionReason ? ` Reason: ${rejectionReason}` : '';
      await createNotification(
        issue.authorId,
        `Your report "${issue.title}" was closed as rejected.${reasonSuffix}`,
        id
      );
    }

    if (user.role === 'ADMIN' || user.role === 'STAFF') {
      await createAuditLog({
        req,
        actor: user,
        action: user.role === 'ADMIN' ? 'admin.issue.update_status' : 'staff.issue.update_status',
        targetType: 'Issue',
        targetId: id,
        metadata: {
          title: issue.title,
          before: { status: issue.status },
          after: { status: updated.status },
          ...(diagnosticSummary && hasDiagnosticContent(diagnosticSummary)
            ? { diagnosticSummary }
            : {}),
          ...(newStatus === 'REJECTED' && rejectionReason ? { rejectionReason } : {}),
        },
      });
    }

    return NextResponse.json(updated);
  } catch (error) {
    if (error instanceof ZodError) {
      return NextResponse.json(
        { message: 'Validation failed', errors: error.errors },
        { status: 400 }
      );
    }
    if (error instanceof Error) {
      return NextResponse.json({ message: 'Failed to update status' }, { status: 500 });
    }
    return NextResponse.json({ message: 'Failed to update status' }, { status: 500 });
  }
}
