import { getSlaInfo, type SlaInfo, type SlaTargetHoursMap } from '@/features/issues/utils/sla';
import type { RouteIssueInput } from '@/features/issues/utils/field-route';

export type DepartmentNextActionReason = 'overdue' | 'due-soon' | 'assigned' | 'in-progress';

export interface DepartmentNextAction {
  issue: RouteIssueInput;
  sla: SlaInfo;
  reason: DepartmentNextActionReason;
  isSlaBreach: boolean;
  isSlaRisk: boolean;
}

type EvaluatedIssue = {
  issue: RouteIssueInput;
  sla: SlaInfo;
};

const ACTIONABLE_STATUSES = new Set(['ASSIGNED', 'IN_PROGRESS']);

function evaluateIssues(
  issues: RouteIssueInput[],
  slaTargets?: SlaTargetHoursMap | null
): EvaluatedIssue[] {
  return issues
    .filter((issue) => ACTIONABLE_STATUSES.has(issue.status))
    .map((issue) => ({
      issue,
      sla: getSlaInfo(
        {
          status: issue.status,
          priority: issue.priority,
          createdAt: issue.createdAt,
          updatedAt: issue.updatedAt,
        },
        slaTargets
      ),
    }));
}

function byDueDateAsc(a: EvaluatedIssue, b: EvaluatedIssue) {
  return a.sla.dueAt.getTime() - b.sla.dueAt.getTime();
}

/**
 * Picks the single most urgent ticket for the department dashboard's
 * "next action" hero: an already-breached SLA first, then the soonest
 * due-soon ticket, then an assigned ticket ready to start, then active work.
 */
export function pickNextDepartmentAction(
  issues: RouteIssueInput[],
  slaTargets?: SlaTargetHoursMap | null
): DepartmentNextAction | null {
  const actionable = evaluateIssues(issues, slaTargets);
  if (actionable.length === 0) return null;

  const overdue = actionable.filter((entry) => entry.sla.state === 'overdue').sort(byDueDateAsc);
  if (overdue.length > 0) {
    return {
      ...overdue[0],
      reason: 'overdue',
      isSlaBreach: true,
      isSlaRisk: true,
    };
  }

  const dueSoon = actionable
    .filter((entry) => entry.sla.state === 'due-soon')
    .sort(byDueDateAsc);
  if (dueSoon.length > 0) {
    return {
      ...dueSoon[0],
      reason: 'due-soon',
      isSlaBreach: false,
      isSlaRisk: true,
    };
  }

  const assigned = actionable.find((entry) => entry.issue.status === 'ASSIGNED');
  if (assigned) {
    return {
      ...assigned,
      reason: 'assigned',
      isSlaBreach: false,
      isSlaRisk: false,
    };
  }

  const inProgress = actionable.find((entry) => entry.issue.status === 'IN_PROGRESS');
  if (inProgress) {
    return {
      ...inProgress,
      reason: 'in-progress',
      isSlaBreach: false,
      isSlaRisk: false,
    };
  }

  return null;
}

/** Counts actionable department tickets that are overdue or due soon (SLA risk). */
export function countDepartmentSlaRisks(
  issues: RouteIssueInput[],
  slaTargets?: SlaTargetHoursMap | null
): number {
  return evaluateIssues(issues, slaTargets).filter(
    ({ sla }) => sla.state === 'overdue' || sla.state === 'due-soon'
  ).length;
}
