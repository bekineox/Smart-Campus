import type { IssueBlockerInfo, WorkBlockerReason } from './schemas.js';

export interface WorkBlockerOption {
  reason: WorkBlockerReason;
  label: string;
  shortLabel: string;
  description: string;
  etaPlaceholder: string;
  chipClassName: string;
}

export const WORK_BLOCKER_OPTIONS: WorkBlockerOption[] = [
  {
    reason: 'WAITING_PARTS',
    label: 'Waiting for Spare Parts',
    shortLabel: 'Waiting Parts',
    description: 'Replacement components or consumables are on order or in procurement.',
    etaPlaceholder: 'e.g. Breaker module arriving Tue 10:00 AM',
    chipClassName:
      'border-amber-500/30 bg-amber-500/10 text-amber-950 dark:border-amber-500/35 dark:bg-amber-500/15 dark:text-amber-300',
  },
  {
    reason: 'EXTERNAL_VENDOR',
    label: 'External Vendor Needed',
    shortLabel: 'External Vendor',
    description: 'Requires specialist contractor, OEM service, or municipal utility support.',
    etaPlaceholder: 'e.g. Elevator contractor scheduled Thu 2:00 PM',
    chipClassName:
      'border-violet-500/30 bg-violet-500/10 text-violet-800 dark:border-violet-500/35 dark:bg-violet-500/15 dark:text-violet-300',
  },
  {
    reason: 'ACCESS_LOCKED',
    label: 'Room / Access Locked',
    shortLabel: 'Access Locked',
    description: 'Technician could not enter room, lab, or utility shaft; awaiting keyholder.',
    etaPlaceholder: 'e.g. Lab coordinator unlocking tomorrow 8:30 AM',
    chipClassName:
      'border-teal-600/30 bg-teal-500/10 text-[#0F3D36] dark:border-teal-400/35 dark:bg-teal-500/15 dark:text-[#7FE0C7]',
  },
  {
    reason: 'SAFETY_ISOLATION',
    label: 'Safety Isolation Required',
    shortLabel: 'Safety Isolation',
    description: 'Area shutoff, electrical lockout/tagout, or occupant clearance needed before repair.',
    etaPlaceholder: 'e.g. Power shutdown window scheduled Tonight 11:00 PM',
    chipClassName:
      'border-rose-500/30 bg-rose-500/10 text-rose-800 dark:border-rose-500/35 dark:bg-rose-500/15 dark:text-rose-300',
  },
];

const OPTION_BY_REASON = new Map<WorkBlockerReason, WorkBlockerOption>(
  WORK_BLOCKER_OPTIONS.map((opt) => [opt.reason, opt]),
);

export const BLOCKER_SET_ACTION = 'issue.blocker.set';
export const BLOCKER_CLEARED_ACTION = 'issue.blocker.cleared';

export function getWorkBlockerMeta(reason: WorkBlockerReason | string): WorkBlockerOption {
  const found = OPTION_BY_REASON.get(reason as WorkBlockerReason);
  return found ?? WORK_BLOCKER_OPTIONS[0];
}

export function isBlockerEligibleStatus(status?: string | null): boolean {
  return status === 'REPORTED' || status === 'ASSIGNED' || status === 'IN_PROGRESS';
}

export interface IssueBlockerFields {
  activeBlockerReason?: string | null;
  activeBlockerEtaNote?: string | null;
  activeBlockerSetAt?: Date | string | null;
  activeBlockerSetById?: string | null;
  activeBlockerSetByName?: string | null;
}

export const CLEARED_BLOCKER_DATA = {
  activeBlockerReason: null,
  activeBlockerEtaNote: null,
  activeBlockerSetAt: null,
  activeBlockerSetById: null,
  activeBlockerSetByName: null,
} as const;

export function parseBlockerFromIssue(
  issue?: (IssueBlockerFields & { status?: string | null }) | null,
): IssueBlockerInfo | null {
  if (!issue) return null;
  if (issue.status !== undefined && !isBlockerEligibleStatus(issue.status)) {
    return null;
  }

  const rawReason =
    typeof issue.activeBlockerReason === 'string' ? issue.activeBlockerReason : '';
  const option = OPTION_BY_REASON.get(rawReason as WorkBlockerReason);
  if (!option || !issue.activeBlockerSetAt) return null;

  const etaNote =
    typeof issue.activeBlockerEtaNote === 'string' &&
    issue.activeBlockerEtaNote.trim().length > 0
      ? issue.activeBlockerEtaNote.trim()
      : null;

  const setByName =
    typeof issue.activeBlockerSetByName === 'string' &&
    issue.activeBlockerSetByName.trim().length > 0
      ? issue.activeBlockerSetByName.trim()
      : null;

  return {
    reason: option.reason,
    label: option.label,
    etaNote,
    setAt: new Date(issue.activeBlockerSetAt).toISOString(),
    setById: issue.activeBlockerSetById ?? null,
    setByName,
  };
}

export function omitActiveBlockerFields<T extends IssueBlockerFields>(
  record: T,
): Omit<T, keyof IssueBlockerFields> {
  const {
    activeBlockerReason: _reason,
    activeBlockerEtaNote: _eta,
    activeBlockerSetAt: _setAt,
    activeBlockerSetById: _setById,
    activeBlockerSetByName: _setByName,
    ...rest
  } = record;
  void _reason;
  void _eta;
  void _setAt;
  void _setById;
  void _setByName;
  return rest;
}

export interface BlockerAuditLogInput {
  action: string;
  targetId: string | null;
  createdAt: Date | string;
  metadata?: unknown;
  actorId?: string | null;
  actor?: { id?: string; name?: string | null } | null;
}

export function parseBlockerFromAuditLog(log?: BlockerAuditLogInput | null): IssueBlockerInfo | null {
  if (!log || log.action !== BLOCKER_SET_ACTION) return null;
  const meta =
    log.metadata && typeof log.metadata === 'object'
      ? (log.metadata as Record<string, unknown>)
      : {};
  const rawReason = typeof meta.reason === 'string' ? meta.reason : '';
  const option = OPTION_BY_REASON.get(rawReason as WorkBlockerReason);
  if (!option) return null;

  const etaNote =
    typeof meta.etaNote === 'string' && meta.etaNote.trim().length > 0
      ? meta.etaNote.trim()
      : null;

  const setByName =
    log.actor?.name?.trim() ||
    (typeof meta.setByName === 'string' && meta.setByName.trim()) ||
    null;

  return {
    reason: option.reason,
    label: option.label,
    etaNote,
    setAt: new Date(log.createdAt).toISOString(),
    setById: log.actor?.id ?? log.actorId ?? null,
    setByName,
  };
}
