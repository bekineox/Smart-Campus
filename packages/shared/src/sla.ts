import type { IssueStatus } from './schemas.js';

export type SlaTargetHoursMap = {
  CRITICAL?: number;
  HIGH?: number;
  MEDIUM?: number;
  LOW?: number;
};

export const DEFAULT_SLA_HOURS_BY_PRIORITY: Record<'CRITICAL' | 'HIGH' | 'MEDIUM' | 'LOW', number> = {
  CRITICAL: 4,
  HIGH: 24,
  MEDIUM: 72,
  LOW: 168,
};

export function slaPolicyToTargetMap(policy?: {
  criticalHours?: number;
  highHours?: number;
  mediumHours?: number;
  lowHours?: number;
} | null): SlaTargetHoursMap {
  if (!policy) return DEFAULT_SLA_HOURS_BY_PRIORITY;
  return {
    CRITICAL: policy.criticalHours ?? DEFAULT_SLA_HOURS_BY_PRIORITY.CRITICAL,
    HIGH: policy.highHours ?? DEFAULT_SLA_HOURS_BY_PRIORITY.HIGH,
    MEDIUM: policy.mediumHours ?? DEFAULT_SLA_HOURS_BY_PRIORITY.MEDIUM,
    LOW: policy.lowHours ?? DEFAULT_SLA_HOURS_BY_PRIORITY.LOW,
  };
}

export function getSlaHoursForPriority(
  priority?: string,
  customTargets?: SlaTargetHoursMap | null,
): number {
  const key = (priority ?? 'MEDIUM').toUpperCase() as keyof typeof DEFAULT_SLA_HOURS_BY_PRIORITY;
  if (key in DEFAULT_SLA_HOURS_BY_PRIORITY) {
    const custom = customTargets?.[key];
    if (typeof custom === 'number' && Number.isFinite(custom) && custom > 0) {
      return custom;
    }
    return DEFAULT_SLA_HOURS_BY_PRIORITY[key];
  }
  const customMedium = customTargets?.MEDIUM;
  if (typeof customMedium === 'number' && Number.isFinite(customMedium) && customMedium > 0) {
    return customMedium;
  }
  return DEFAULT_SLA_HOURS_BY_PRIORITY.MEDIUM;
}

export type SlaInfo = {
  dueAt: Date;
  dueLabel: string;
  targetLabel: string;
  state: 'resolved' | 'verification' | 'overdue' | 'due-soon' | 'on-track' | 'rejected';
  statusText: string;
  detailText: string;
  progressPercent: number;
};

function formatDueLabel(date: Date) {
  return date.toLocaleString(undefined, {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function formatDuration(hours: number) {
  if (hours < 24) return `${hours}h`;
  const days = Math.round(hours / 24);
  return `${days} day${days === 1 ? '' : 's'}`;
}

export function getSlaInfo(
  issue: {
    priority?: string;
    status: IssueStatus | string;
    createdAt: string | Date;
    updatedAt?: string | Date;
  },
  customTargets?: SlaTargetHoursMap | null,
): SlaInfo {
  const targetHours = getSlaHoursForPriority(issue.priority, customTargets);
  const createdAt = new Date(issue.createdAt);
  const dueAt = new Date(createdAt.getTime() + targetHours * 60 * 60 * 1000);
  const now = new Date();
  const totalMs = dueAt.getTime() - createdAt.getTime();
  const elapsedMs = Math.max(0, now.getTime() - createdAt.getTime());
  const remainingMs = dueAt.getTime() - now.getTime();
  const progressPercent = Math.min(100, Math.max(8, Math.round((elapsedMs / totalMs) * 100)));
  const dueLabel = formatDueLabel(dueAt);
  const targetLabel = formatDuration(targetHours);

  if (issue.status === 'RESOLVED') {
    return {
      dueAt,
      dueLabel,
      targetLabel,
      state: 'resolved',
      statusText: 'Resolved',
      detailText: `Target was ${targetLabel} from report time.`,
      progressPercent: 100,
    };
  }

  if (issue.status === 'REJECTED') {
    return {
      dueAt,
      dueLabel,
      targetLabel,
      state: 'rejected',
      statusText: 'Closed as rejected',
      detailText: 'This report is no longer in the resolution SLA queue.',
      progressPercent: 100,
    };
  }

  if (issue.status === 'VERIFICATION') {
    return {
      dueAt,
      dueLabel,
      targetLabel,
      state: 'verification',
      statusText: 'Awaiting student verification',
      detailText: `Department marked it fixed. Please verify before ${dueLabel}.`,
      progressPercent,
    };
  }

  if (remainingMs <= 0) {
    const overdueHours = Math.ceil(Math.abs(remainingMs) / (60 * 60 * 1000));
    return {
      dueAt,
      dueLabel,
      targetLabel,
      state: 'overdue',
      statusText: 'SLA overdue',
      detailText: `Target resolution time passed about ${formatDuration(overdueHours)} ago.`,
      progressPercent: 100,
    };
  }

  const remainingHours = Math.ceil(remainingMs / (60 * 60 * 1000));
  const state = remainingMs <= totalMs * 0.25 ? 'due-soon' : 'on-track';
  return {
    dueAt,
    dueLabel,
    targetLabel,
    state,
    statusText: state === 'due-soon' ? 'Due soon' : 'On track',
    detailText: `${formatDuration(remainingHours)} remaining · due ${dueLabel}`,
    progressPercent,
  };
}

export interface SlaPolicyConfig {
  id: string;
  criticalHours: number;
  highHours: number;
  mediumHours: number;
  lowHours: number;
  verificationReminderHours: number;
  autoCloseVerificationHours: number;
  autoBumpPriorityOnSweep: boolean;
  lastSweepAt: string | null;
  lastSweepSummary: {
    escalatedCount?: number;
    pausedByBlockerCount?: number;
    verificationRemindedCount?: number;
    verificationAutoClosedCount?: number;
  } | null;
  updatedAt: string | null;
  updatedBy: string | null;
}
