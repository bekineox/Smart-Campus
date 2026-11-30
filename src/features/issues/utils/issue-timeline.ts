import type { WorkLog } from '@/features/issues/components/detail/types';

export interface IssueAuditLogRecord {
  id: string;
  action: string;
  createdAt: Date | string;
  metadata?: unknown;
  actor?: {
    id?: string | null;
    name?: string | null;
    role?: string | null;
  } | null;
}

const INTERNAL_ONLY_ACTIONS = new Set([
  'admin.issue.delete',
  'staff.issue.internal_note',
]);

function readMetaRecord(metadata: unknown): Record<string, unknown> {
  if (!metadata || typeof metadata !== 'object' || Array.isArray(metadata)) {
    return {};
  }
  return metadata as Record<string, unknown>;
}

function formatActionFallback(action: string): string {
  return action
    .replace(/^(admin|staff|student|routing|sla)\./i, '')
    .replace(/[._]+/g, ' ')
    .replace(/\b\w/g, (ch) => ch.toUpperCase());
}

function summarizeAuditMessage(
  log: IssueAuditLogRecord,
  includeInternal: boolean
): string | null {
  const meta = readMetaRecord(log.metadata);
  const after = readMetaRecord(meta.after);
  const before = readMetaRecord(meta.before);

  switch (log.action) {
    case 'admin.issue.update_status':
    case 'staff.issue.update_status': {
      const fromStatus = typeof before.status === 'string' ? before.status : null;
      const toStatus = typeof after.status === 'string' ? after.status : null;
      const statusText =
        fromStatus && toStatus
          ? `Status changed from ${fromStatus} to ${toStatus}`
          : toStatus
            ? `Status updated to ${toStatus}`
            : 'Status updated';

      const diag = readMetaRecord(meta.diagnosticSummary);
      const actionTaken =
        typeof diag.actionTaken === 'string' ? diag.actionTaken.trim() : '';
      return actionTaken ? `${statusText} — ${actionTaken}` : statusText;
    }

    case 'student.issue.update': {
      const changed = Array.isArray(meta.changedFields)
        ? meta.changedFields.filter((f): f is string => typeof f === 'string')
        : [];
      return changed.length > 0
        ? `Reporter updated report details (${changed.join(', ')})`
        : 'Reporter updated report details';
    }

    case 'student.issue.verification_approved': {
      const rating = typeof meta.rating === 'number' ? ` (${meta.rating}/5 rating)` : '';
      return `Student confirmed and approved resolution${rating}`;
    }

    case 'student.issue.verification_disputed': {
      const reason =
        typeof meta.reason === 'string' && meta.reason.trim()
          ? `: "${meta.reason.trim()}"`
          : '';
      return `Reporter reopened issue during verification${reason}`;
    }

    case 'staff.issue.blocker.set':
    case 'admin.issue.blocker.set': {
      const reasonLabel =
        typeof meta.reasonLabel === 'string'
          ? meta.reasonLabel
          : typeof meta.reasonCode === 'string'
            ? meta.reasonCode
            : 'Pending dependency';
      return includeInternal
        ? `Work paused (${reasonLabel})`
        : 'Department flagged a temporary repair dependency';
    }

    case 'staff.issue.blocker.cleared':
    case 'admin.issue.blocker.cleared':
      return 'Work blocker cleared — repair resumed';

    case 'admin.issue.escalate':
    case 'admin.sla.escalate':
    case 'sla.sweep.escalate': {
      const nextPriority =
        typeof after.priority === 'string' ? ` (Priority: ${after.priority})` : '';
      return `SLA escalation triggered${nextPriority}`;
    }

    case 'routing.rule.auto_assign': {
      const deptName =
        typeof meta.departmentName === 'string' ? ` to ${meta.departmentName}` : '';
      return `Auto-routed${deptName}`;
    }

    case 'admin.issue.bulk_route':
      return 'Routed to operational department';

    case 'admin.issue.bulk_priority': {
      const priority = typeof after.priority === 'string' ? after.priority : null;
      return priority ? `Priority updated to ${priority}` : 'Priority updated';
    }

    case 'staff.issue.claim':
      return includeInternal
        ? 'Technician claimed ticket from department pool'
        : 'Department technician picked up this ticket';

    default:
      if (!includeInternal && INTERNAL_ONLY_ACTIONS.has(log.action)) {
        return null;
      }
      return formatActionFallback(log.action);
  }
}

/**
 * Converts persisted `Issue` `AuditLog` entries into timeline `WorkLog` items,
 * automatically redacting technician identities/internal notes when viewed by students.
 */
export function formatIssueAuditLogsToWorkLogs(
  logs: IssueAuditLogRecord[],
  options: { includeInternal: boolean }
): WorkLog[] {
  const results: WorkLog[] = [];

  for (const log of logs) {
    if (!options.includeInternal && INTERNAL_ONLY_ACTIONS.has(log.action)) {
      continue;
    }
    const message = summarizeAuditMessage(log, options.includeInternal);
    if (!message) continue;

    const actorRole = log.actor?.role ?? 'SYSTEM';
    const staffName = options.includeInternal
      ? log.actor?.name?.trim() || 'Campus System'
      : actorRole === 'STUDENT'
        ? 'Reporter'
        : 'Operations Team';

    results.push({
      id: log.id,
      message,
      createdAt:
        log.createdAt instanceof Date
          ? log.createdAt.toISOString()
          : String(log.createdAt),
      staff: {
        id: log.actor?.id ?? 'system',
        name: staffName,
      },
    });
  }

  return results;
}
