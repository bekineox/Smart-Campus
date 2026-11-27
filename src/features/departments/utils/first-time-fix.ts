export interface FtfIssueInput {
  id: string;
  title: string;
  location: string;
  status: string;
  description?: string | null;
  assignedStaffId?: string | null;
  assignedStaff?: { id?: string; name?: string | null } | null;
  updatedAt: Date | string;
}

export interface DisputeAuditLogInput {
  targetId: string | null;
  createdAt: Date | string;
  metadata?: unknown;
}

export interface DisputedFixSummary {
  id: string;
  title: string;
  location: string;
  status: string;
  technicianName: string | null;
  disputeCount: number;
  lastDisputeReason: string | null;
  updatedAt: string;
}

export interface FirstTimeFixMetrics {
  firstTimeFixRate: number | null;
  verifiedFirstTryCount: number;
  disputedIssuesCount: number;
  totalDisputeEvents: number;
  currentlyReopenedCount: number;
  evaluatedCount: number;
  recentDisputed: DisputedFixSummary[];
}

export const LEGACY_VERIFICATION_FAILED_MARKER = '❌ Verification Failed:';

export function extractLegacyVerificationFailureReason(
  description?: string | null
): string | null {
  if (!description) return null;
  const idx = description.lastIndexOf(LEGACY_VERIFICATION_FAILED_MARKER);
  if (idx === -1) return null;
  const after = description
    .slice(idx + LEGACY_VERIFICATION_FAILED_MARKER.length)
    .split(/\r?\n/)[0]
    ?.trim();
  return after || 'Student reported fix incomplete';
}

export function computeFirstTimeFixMetrics(
  issues: FtfIssueInput[],
  disputeLogs: DisputeAuditLogInput[] = []
): FirstTimeFixMetrics {
  const disputeCountByIssue = new Map<string, number>();
  const lastReasonByIssue = new Map<string, string>();

  for (const log of disputeLogs) {
    if (!log.targetId) continue;
    disputeCountByIssue.set(
      log.targetId,
      (disputeCountByIssue.get(log.targetId) ?? 0) + 1
    );
    if (!lastReasonByIssue.has(log.targetId)) {
      const meta =
        log.metadata && typeof log.metadata === 'object'
          ? (log.metadata as Record<string, unknown>)
          : {};
      if (typeof meta.reason === 'string' && meta.reason.trim()) {
        lastReasonByIssue.set(log.targetId, meta.reason.trim());
      }
    }
  }

  let verifiedFirstTryCount = 0;
  let disputedIssuesCount = 0;
  let totalDisputeEvents = 0;
  let currentlyReopenedCount = 0;
  const disputedSummaries: DisputedFixSummary[] = [];

  for (const issue of issues) {
    const auditDisputes = disputeCountByIssue.get(issue.id) ?? 0;
    const legacyReason = extractLegacyVerificationFailureReason(issue.description);
    const hasLegacyDispute = Boolean(legacyReason);
    const disputeCount =
      auditDisputes > 0 ? auditDisputes : hasLegacyDispute ? 1 : 0;

    if (disputeCount > 0) {
      disputedIssuesCount += 1;
      totalDisputeEvents += disputeCount;
      if (issue.status !== 'RESOLVED' && issue.status !== 'REJECTED') {
        currentlyReopenedCount += 1;
      }
      disputedSummaries.push({
        id: issue.id,
        title: issue.title,
        location: issue.location,
        status: issue.status,
        technicianName: issue.assignedStaff?.name?.trim() ?? null,
        disputeCount,
        lastDisputeReason:
          lastReasonByIssue.get(issue.id) ?? legacyReason ?? null,
        updatedAt: new Date(issue.updatedAt).toISOString(),
      });
    } else if (issue.status === 'RESOLVED') {
      verifiedFirstTryCount += 1;
    }
  }

  disputedSummaries.sort(
    (a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime()
  );

  const evaluatedCount = verifiedFirstTryCount + disputedIssuesCount;
  const firstTimeFixRate =
    evaluatedCount > 0
      ? Math.round((verifiedFirstTryCount / evaluatedCount) * 100)
      : null;

  return {
    firstTimeFixRate,
    verifiedFirstTryCount,
    disputedIssuesCount,
    totalDisputeEvents,
    currentlyReopenedCount,
    evaluatedCount,
    recentDisputed: disputedSummaries.slice(0, 6),
  };
}
