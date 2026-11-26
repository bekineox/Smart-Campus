import { Building2, Clock, Loader2, Star, User, Users } from 'lucide-react';
import { cn, formatRelativeTime } from '@/lib/utils';
import { getSlaInfo } from '@/features/issues/utils/sla';
import { StatusBadge } from '@/components/ui/status-badge';
import { PriorityBadge } from '@/components/ui/priority-badge';
import type { IssueDetailData, IssueDetailPermissions } from './types';

function formatCategory(category: string) {
  return category.replaceAll('_', ' ').toLowerCase();
}

function formatDateTime(dateString: string) {
  return new Date(dateString).toLocaleString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
}

export function IssueDescriptionCard({
  issue,
}: {
  issue: Pick<IssueDetailData, 'description' | 'status' | 'rating' | 'resolutionFeedback'>;
}) {
  return (
    <section className="rounded-lg border border-border bg-card p-5 shadow-xs space-y-4">
      <div className="flex items-center justify-between border-b border-border/60 pb-2.5">
        <h2 className="text-[14px] font-semibold text-foreground">Issue Description</h2>
      </div>

      <p className="whitespace-pre-wrap text-[13.5px] leading-relaxed text-foreground">
        {issue.description}
      </p>

      {issue.status === 'RESOLVED' && (issue.rating || issue.resolutionFeedback) && (
        <div className="rounded-lg border border-emerald-500/20 bg-emerald-500/5 p-4 space-y-2">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-emerald-800">
              Student Resolution Feedback
            </span>
            {issue.rating ? (
              <span className="flex gap-0.5 text-amber-500" aria-label={`${issue.rating} out of 5 stars`}>
                {[1, 2, 3, 4, 5].map((star) => (
                  <Star
                    key={star}
                    className="h-3.5 w-3.5"
                    fill={issue.rating! >= star ? 'currentColor' : 'none'}
                  />
                ))}
              </span>
            ) : null}
          </div>
          {issue.resolutionFeedback ? (
            <p className="text-[13px] font-medium italic leading-relaxed text-emerald-950">
              &ldquo;{issue.resolutionFeedback}&rdquo;
            </p>
          ) : (
            <p className="text-[12px] italic text-emerald-700">No written feedback provided.</p>
          )}
        </div>
      )}
    </section>
  );
}

interface IssueMetadataProps {
  issue: Pick<
    IssueDetailData,
    | 'category'
    | 'status'
    | 'priority'
    | 'author'
    | 'assignedDepartment'
    | 'assignedStaff'
    | 'affectedStudentsCount'
    | 'impactLevel'
    | 'createdAt'
    | 'updatedAt'
  >;
  permissions: Pick<IssueDetailPermissions, 'canAssignStaff'>;
  staffMembers?: Array<{ id: string; name: string }>;
  isAssigningStaff?: boolean;
  onAssignStaff?: (staffId: string) => void;
}

const SLA_TEXT_COLOR: Record<ReturnType<typeof getSlaInfo>['state'], string> = {
  overdue: 'text-rose-700',
  'due-soon': 'text-amber-700',
  'on-track': 'text-emerald-700',
  verification: 'text-sky-700',
  resolved: 'text-muted-foreground',
  rejected: 'text-muted-foreground',
};

export function IssueMetadata({
  issue,
  permissions,
  staffMembers = [],
  isAssigningStaff = false,
  onAssignStaff,
}: IssueMetadataProps) {
  const sla = getSlaInfo({
    status: issue.status,
    priority: issue.priority,
    createdAt: issue.createdAt,
    updatedAt: issue.updatedAt,
  });

  return (
    <section className="rounded-lg border border-border bg-card p-5 shadow-xs space-y-4">
      <div className="border-b border-border/60 pb-2.5">
        <h2 className="text-[13px] font-semibold uppercase tracking-wider text-muted-foreground">
          Ticket Properties
        </h2>
      </div>

      <dl className="divide-y divide-border/50 text-[13px]">
        <div className="flex items-center justify-between gap-3 py-2.5 first:pt-0">
          <dt className="text-[12px] font-medium text-muted-foreground">Status</dt>
          <dd>
            <StatusBadge status={issue.status} />
          </dd>
        </div>

        <div className="flex items-center justify-between gap-3 py-2.5">
          <dt className="text-[12px] font-medium text-muted-foreground">Priority</dt>
          <dd>
            <PriorityBadge priority={issue.priority ?? 'MEDIUM'} />
          </dd>
        </div>

        <div className="flex items-start justify-between gap-3 py-2.5">
          <dt className="text-[12px] font-medium text-muted-foreground">SLA Deadline</dt>
          <dd className="text-right">
            <p className={cn('inline-flex items-center gap-1 text-[12px] font-semibold', SLA_TEXT_COLOR[sla.state])}>
              <Clock className="h-3.5 w-3.5 shrink-0" />
              {sla.statusText}
            </p>
            <p className="text-[11px] text-muted-foreground tabular-nums mt-0.5">
              Target: {sla.dueLabel}
            </p>
          </dd>
        </div>

        <div className="flex items-center justify-between gap-3 py-2.5">
          <dt className="text-[12px] font-medium text-muted-foreground">Department</dt>
          <dd className="flex items-center gap-1.5 font-medium text-foreground truncate max-w-[200px]">
            <Building2 className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
            <span className="truncate">{issue.assignedDepartment?.name ?? 'Unassigned'}</span>
          </dd>
        </div>

        <div className="py-2.5 space-y-1.5">
          <div className="flex items-center justify-between gap-3">
            <dt className="text-[12px] font-medium text-muted-foreground">Assignee</dt>
            {!permissions.canAssignStaff && (
              <dd className="flex items-center gap-1.5 font-medium text-foreground truncate max-w-[200px]">
                <User className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
                <span className="truncate">{issue.assignedStaff?.name ?? 'Unassigned'}</span>
              </dd>
            )}
          </div>

          {permissions.canAssignStaff && (
            <dd className="relative">
              <select
                aria-label="Assign staff member"
                className="w-full rounded-md border border-input bg-background px-2.5 py-1.5 text-[12.5px] font-medium text-foreground outline-none transition-colors focus:border-primary focus:ring-1 focus:ring-ring"
                value={issue.assignedStaff?.id || ''}
                onChange={(e) => onAssignStaff?.(e.target.value)}
                disabled={isAssigningStaff}
              >
                <option value="">Unassigned</option>
                {staffMembers.map((staff) => (
                  <option key={staff.id} value={staff.id}>
                    {staff.name}
                  </option>
                ))}
              </select>
              {isAssigningStaff && (
                <Loader2 className="absolute right-7 top-1/2 h-3.5 w-3.5 -translate-y-1/2 animate-spin text-muted-foreground" />
              )}
            </dd>
          )}
        </div>

        <div className="flex items-center justify-between gap-3 py-2.5">
          <dt className="text-[12px] font-medium text-muted-foreground">Category</dt>
          <dd className="font-medium capitalize text-foreground">
            {formatCategory(issue.category)}
          </dd>
        </div>

        <div className="flex items-center justify-between gap-3 py-2.5">
          <dt className="text-[12px] font-medium text-muted-foreground">Reporter</dt>
          <dd className="flex items-center gap-1.5 font-medium text-foreground truncate max-w-[200px]">
            <User className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
            <span className="truncate">{issue.author?.name ?? 'Student'}</span>
          </dd>
        </div>

        <div className="flex items-center justify-between gap-3 py-2.5">
          <dt className="text-[12px] font-medium text-muted-foreground">Affected Students</dt>
          <dd className="inline-flex items-center gap-1.5 font-semibold text-primary tabular-nums">
            <Users className="h-3.5 w-3.5" />
            {issue.affectedStudentsCount}
          </dd>
        </div>

        <div className="flex items-start justify-between gap-3 pt-2.5">
          <dt className="text-[12px] font-medium text-muted-foreground">Timestamps</dt>
          <dd className="text-right text-[11.5px] text-muted-foreground tabular-nums">
            <p>Created {formatDateTime(issue.createdAt)}</p>
            <p className="mt-0.5">Updated {formatRelativeTime(issue.updatedAt)}</p>
          </dd>
        </div>
      </dl>
    </section>
  );
}
