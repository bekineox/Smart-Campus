import { User, Star, Loader2 } from 'lucide-react';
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

interface IssueMetadataProps {
  issue: Pick<
    IssueDetailData,
    | 'category'
    | 'author'
    | 'assignedStaff'
    | 'affectedStudentsCount'
    | 'impactLevel'
    | 'createdAt'
    | 'description'
    | 'status'
    | 'rating'
    | 'resolutionFeedback'
  >;
  permissions: Pick<IssueDetailPermissions, 'canAssignStaff'>;
  staffMembers?: Array<{ id: string; name: string }>;
  isAssigningStaff?: boolean;
  onAssignStaff?: (staffId: string) => void;
}

export function IssueMetadata({
  issue,
  permissions,
  staffMembers = [],
  isAssigningStaff = false,
  onAssignStaff,
}: IssueMetadataProps) {
  return (
    <>
      <dl className="grid gap-4 pt-5 sm:grid-cols-2 lg:grid-cols-6">
        <div className="min-w-0">
          <dt className="text-[11px] font-semibold uppercase text-muted-foreground">Category</dt>
          <dd className="mt-1 text-[14px] font-semibold capitalize text-foreground">
            {formatCategory(issue.category)}
          </dd>
        </div>
        <div className="min-w-0">
          <dt className="text-[11px] font-semibold uppercase text-muted-foreground">Reported By</dt>
          <dd className="mt-1 flex items-center gap-1.5 text-[14px] font-semibold text-foreground">
            <User className="h-4 w-4 shrink-0 text-muted-foreground" />
            <span className="truncate">{issue.author?.name ?? 'Student'}</span>
          </dd>
        </div>
        <div className="min-w-0">
          <dt className="text-[11px] font-semibold uppercase text-muted-foreground">Assigned To</dt>
          <dd className="mt-1 flex items-center gap-1.5 text-[14px] font-semibold text-foreground">
            {permissions.canAssignStaff ? (
              <div className="relative w-full">
                <select
                  className="w-full rounded border border-input bg-background px-2 py-1 text-[13px] outline-none focus:ring-1 focus:ring-ring"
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
                  <Loader2 className="absolute right-6 top-1/2 -translate-y-1/2 h-3.5 w-3.5 animate-spin text-muted-foreground" />
                )}
              </div>
            ) : (
              <>
                <User className="h-4 w-4 shrink-0 text-muted-foreground" />
                <span className="truncate">{issue.assignedStaff?.name ?? 'Unassigned'}</span>
              </>
            )}
          </dd>
        </div>
        <div className="min-w-0">
          <dt className="text-[11px] font-semibold uppercase text-muted-foreground">
            Affected Students
          </dt>
          <dd className="mt-1 text-[22px] font-bold text-primary">
            {issue.affectedStudentsCount}
          </dd>
        </div>
        <div className="min-w-0">
          <dt className="text-[11px] font-semibold uppercase text-muted-foreground">Impact</dt>
          <dd className="mt-1 text-[14px] font-semibold capitalize text-foreground">
            {issue.impactLevel.toLowerCase()}
          </dd>
        </div>
        <div className="min-w-0">
          <dt className="text-[11px] font-semibold uppercase text-muted-foreground">Reported</dt>
          <dd className="mt-1 text-[13px] font-medium text-foreground">
            {formatDateTime(issue.createdAt)}
          </dd>
        </div>
      </dl>

      <div className="mt-5 rounded-lg bg-secondary/30 p-4">
        <p className="text-[13px] leading-relaxed text-foreground whitespace-pre-wrap">
          {issue.description}
        </p>
      </div>

      {issue.status === 'RESOLVED' && (issue.rating || issue.resolutionFeedback) && (
        <div className="mt-5 rounded-lg border border-emerald-500/20 bg-emerald-500/5 p-4 space-y-2">
          <div className="flex items-center gap-2">
            <span className="text-[12px] font-bold text-emerald-800 uppercase tracking-wider">
              Student Resolution Feedback
            </span>
            <span className="flex gap-0.5 text-amber-500">
              {issue.rating &&
                [1, 2, 3, 4, 5].map((star) => (
                  <Star
                    key={star}
                    className="h-3.5 w-3.5"
                    fill={issue.rating! >= star ? 'currentColor' : 'none'}
                  />
                ))}
            </span>
          </div>
          {issue.resolutionFeedback ? (
            <p className="text-[13px] italic font-semibold text-emerald-900 leading-relaxed">
              &ldquo;{issue.resolutionFeedback}&rdquo;
            </p>
          ) : (
            <p className="text-[12px] text-emerald-700 italic">No feedback comment provided.</p>
          )}
        </div>
      )}
    </>
  );
}
