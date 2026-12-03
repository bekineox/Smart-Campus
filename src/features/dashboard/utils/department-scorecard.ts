import {
  getSlaHoursForPriority,
  type SlaTargetHoursMap,
} from '@/features/issues/utils/sla';

export type AnalyticsRange = '7d' | '30d' | '90d' | 'all';

export const ANALYTICS_RANGE_OPTIONS: Array<{
  value: AnalyticsRange;
  label: string;
  shortLabel: string;
}> = [
  { value: '7d', label: 'Last 7 days', shortLabel: '7d' },
  { value: '30d', label: 'Last 30 days', shortLabel: '30d' },
  { value: '90d', label: 'Semester (90 days)', shortLabel: '90d' },
  { value: 'all', label: 'All time', shortLabel: 'All' },
];

export const SLA_HOURS_BY_PRIORITY: Record<string, number> = {
  CRITICAL: 4,
  HIGH: 24,
  MEDIUM: 72,
  LOW: 168,
};

export interface ScorecardDepartmentInput {
  id: string;
  name: string;
  isOperational: boolean;
}

export interface ScorecardIssueInput {
  assignedDepartmentId: string | null;
  status: string;
  priority: string;
  category?: string;
  createdAt: Date | string;
  updatedAt: Date | string;
  rating?: number | null;
}

export interface DepartmentScorecardRow {
  departmentId: string | null;
  departmentName: string;
  isOperational: boolean;
  totalIssues: number;
  activeIssues: number;
  resolvedIssues: number;
  rejectedIssues: number;
  resolutionRate: number;
  currentlyOverdueCount: number;
  slaMetCount: number;
  slaBreachedCount: number;
  slaComplianceRate: number | null;
  avgResolutionHours: number | null;
  avgRating: number | null;
  ratedCount: number;
}

export function isAnalyticsRange(value: string | null | undefined): value is AnalyticsRange {
  return value === '7d' || value === '30d' || value === '90d' || value === 'all';
}

export function getRangeStartDate(range: AnalyticsRange, now: Date = new Date()): Date | null {
  if (range === 'all') return null;
  const days = range === '7d' ? 7 : range === '30d' ? 30 : 90;
  return new Date(now.getTime() - days * 24 * 60 * 60 * 1000);
}

export function formatResolutionDurationHours(hours: number | null): string {
  if (hours === null || !Number.isFinite(hours)) return '—';
  if (hours < 1) {
    const mins = Math.max(1, Math.round(hours * 60));
    return `${mins}m`;
  }
  if (hours < 24) {
    return `${hours.toFixed(1)}h`;
  }
  const days = hours / 24;
  return `${days.toFixed(1)}d`;
}

interface MutableDeptAccumulator {
  departmentId: string | null;
  departmentName: string;
  isOperational: boolean;
  totalIssues: number;
  activeIssues: number;
  resolvedIssues: number;
  rejectedIssues: number;
  currentlyOverdueCount: number;
  slaMetCount: number;
  slaBreachedCount: number;
  resolutionHoursSum: number;
  ratingSum: number;
  ratedCount: number;
}

function createAccumulator(
  departmentId: string | null,
  departmentName: string,
  isOperational: boolean
): MutableDeptAccumulator {
  return {
    departmentId,
    departmentName,
    isOperational,
    totalIssues: 0,
    activeIssues: 0,
    resolvedIssues: 0,
    rejectedIssues: 0,
    currentlyOverdueCount: 0,
    slaMetCount: 0,
    slaBreachedCount: 0,
    resolutionHoursSum: 0,
    ratingSum: 0,
    ratedCount: 0,
  };
}

/**
 * Aggregates per-department SLA compliance %, average resolution hours,
 * active overdue count, and average student verification rating.
 */
export function buildDepartmentScorecard(
  departments: ScorecardDepartmentInput[],
  issues: ScorecardIssueInput[],
  now: Date = new Date(),
  slaTargets?: SlaTargetHoursMap | null
): DepartmentScorecardRow[] {
  const nowMs = now.getTime();
  const accumulators = new Map<string, MutableDeptAccumulator>();

  for (const dept of departments) {
    if (dept.isOperational) {
      accumulators.set(dept.id, createAccumulator(dept.id, dept.name, true));
    }
  }

  for (const issue of issues) {
    const deptKey = issue.assignedDepartmentId ?? '__unassigned__';
    let acc = accumulators.get(deptKey);
    if (!acc) {
      const matchedDept = issue.assignedDepartmentId
        ? departments.find((d) => d.id === issue.assignedDepartmentId)
        : null;
      acc = createAccumulator(
        issue.assignedDepartmentId,
        matchedDept?.name ?? (issue.assignedDepartmentId ? 'Archived Department' : 'Unassigned Queue'),
        Boolean(matchedDept?.isOperational)
      );
      accumulators.set(deptKey, acc);
    }

    acc.totalIssues += 1;

    const createdMs = new Date(issue.createdAt).getTime();
    const updatedMs = new Date(issue.updatedAt).getTime();
    const targetHours = getSlaHoursForPriority(issue.priority, slaTargets);
    const targetMs = targetHours * 60 * 60 * 1000;

    if (typeof issue.rating === 'number' && issue.rating >= 1 && issue.rating <= 5) {
      acc.ratingSum += issue.rating;
      acc.ratedCount += 1;
    }

    if (issue.status === 'RESOLVED') {
      acc.resolvedIssues += 1;
      const resolutionMs = Math.max(0, updatedMs - createdMs);
      acc.resolutionHoursSum += resolutionMs / (60 * 60 * 1000);
      if (resolutionMs <= targetMs) {
        acc.slaMetCount += 1;
      } else {
        acc.slaBreachedCount += 1;
      }
    } else if (issue.status === 'REJECTED') {
      acc.rejectedIssues += 1;
    } else {
      acc.activeIssues += 1;
      if (issue.status !== 'VERIFICATION' && nowMs - createdMs > targetMs) {
        acc.currentlyOverdueCount += 1;
        acc.slaBreachedCount += 1;
      }
    }
  }

  return finalizeScorecardRows(accumulators);
}

function finalizeScorecardRows(
  accumulators: Map<string, MutableDeptAccumulator>
): DepartmentScorecardRow[] {
  return Array.from(accumulators.values())
    .map<DepartmentScorecardRow>((acc) => {
      const slaEvaluated = acc.slaMetCount + acc.slaBreachedCount;
      const slaComplianceRate =
        slaEvaluated > 0 ? Math.round((acc.slaMetCount / slaEvaluated) * 100) : null;
      const avgResolutionHours =
        acc.resolvedIssues > 0
          ? Number((acc.resolutionHoursSum / acc.resolvedIssues).toFixed(1))
          : null;
      const avgRating =
        acc.ratedCount > 0 ? Number((acc.ratingSum / acc.ratedCount).toFixed(2)) : null;
      const resolutionRate =
        acc.totalIssues > 0 ? Math.round((acc.resolvedIssues / acc.totalIssues) * 100) : 0;

      return {
        departmentId: acc.departmentId,
        departmentName: acc.departmentName,
        isOperational: acc.isOperational,
        totalIssues: acc.totalIssues,
        activeIssues: acc.activeIssues,
        resolvedIssues: acc.resolvedIssues,
        rejectedIssues: acc.rejectedIssues,
        resolutionRate,
        currentlyOverdueCount: acc.currentlyOverdueCount,
        slaMetCount: acc.slaMetCount,
        slaBreachedCount: acc.slaBreachedCount,
        slaComplianceRate,
        avgResolutionHours,
        avgRating,
        ratedCount: acc.ratedCount,
      };
    })
    .sort((a, b) => {
      // Operational departments first, unassigned/archived at the bottom
      if (a.isOperational !== b.isOperational) return a.isOperational ? -1 : 1;
      // Sort by compliance rate descending (unscored after scored)
      if (a.slaComplianceRate !== null && b.slaComplianceRate !== null) {
        if (b.slaComplianceRate !== a.slaComplianceRate) {
          return b.slaComplianceRate - a.slaComplianceRate;
        }
      } else if (a.slaComplianceRate !== null || b.slaComplianceRate !== null) {
        return a.slaComplianceRate !== null ? -1 : 1;
      }
      if (b.totalIssues !== a.totalIssues) return b.totalIssues - a.totalIssues;
      return a.departmentName.localeCompare(b.departmentName);
    });
}

export interface DepartmentScorecardAggregateRow {
  assignedDepartmentId: string | null;
  totalIssues: number;
  activeIssues: number;
  resolvedIssues: number;
  rejectedIssues: number;
  currentlyOverdueCount: number;
  slaMetCount: number;
  slaBreachedCount: number;
  resolutionHoursSum: number;
  ratingSum: number;
  ratedCount: number;
}

export function buildDepartmentScorecardFromAggregates(
  departments: ScorecardDepartmentInput[],
  aggregates: DepartmentScorecardAggregateRow[]
): DepartmentScorecardRow[] {
  const accumulators = new Map<string, MutableDeptAccumulator>();

  for (const dept of departments) {
    if (dept.isOperational) {
      accumulators.set(dept.id, createAccumulator(dept.id, dept.name, true));
    }
  }

  for (const row of aggregates) {
    const deptKey = row.assignedDepartmentId ?? '__unassigned__';
    const matchedDept = row.assignedDepartmentId
      ? departments.find((d) => d.id === row.assignedDepartmentId)
      : null;

    const acc =
      accumulators.get(deptKey) ??
      createAccumulator(
        row.assignedDepartmentId,
        matchedDept?.name ??
          (row.assignedDepartmentId ? 'Archived Department' : 'Unassigned Queue'),
        Boolean(matchedDept?.isOperational)
      );

    acc.totalIssues += Number(row.totalIssues) || 0;
    acc.activeIssues += Number(row.activeIssues) || 0;
    acc.resolvedIssues += Number(row.resolvedIssues) || 0;
    acc.rejectedIssues += Number(row.rejectedIssues) || 0;
    acc.currentlyOverdueCount += Number(row.currentlyOverdueCount) || 0;
    acc.slaMetCount += Number(row.slaMetCount) || 0;
    acc.slaBreachedCount += Number(row.slaBreachedCount) || 0;
    acc.resolutionHoursSum += Number(row.resolutionHoursSum) || 0;
    acc.ratingSum += Number(row.ratingSum) || 0;
    acc.ratedCount += Number(row.ratedCount) || 0;

    accumulators.set(deptKey, acc);
  }

  return finalizeScorecardRows(accumulators);
}
