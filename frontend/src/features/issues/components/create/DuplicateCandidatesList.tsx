import Link from 'next/link';
import { AlertTriangle, ArrowRight, Loader2, ThumbsUp } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { StatusBadge } from '@/components/ui/status-badge';
import type { IssueStatus } from '@/lib/design-system';
import type { DuplicateCandidate } from '../../hooks/useCreateIssue';

interface DuplicateCandidatesListProps {
  candidates: DuplicateCandidate[];
  supportingId?: string | null;
  onSupportDuplicate?: (issueId: string) => void;
  markAffected?: boolean;
  onMarkAffectedChange?: (next: boolean) => void;
}

export function DuplicateCandidatesList({
  candidates,
  supportingId,
  onSupportDuplicate,
  markAffected = true,
  onMarkAffectedChange,
}: DuplicateCandidatesListProps) {
  if (!candidates || candidates.length === 0) return null;

  return (
    <div className="mb-5 space-y-3 rounded-lg border border-amber-500/30 bg-amber-500/10 p-4">
      <div className="flex items-start gap-2.5">
        <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
        <div className="space-y-1.5">
          <div>
            <p className="text-[13px] font-semibold text-foreground">
              Similar active issue{candidates.length > 1 ? 's' : ''} already reported
            </p>
            <p className="mt-0.5 text-[12px] text-muted-foreground">
              Supporting an existing ticket boosts its campus priority immediately without creating a duplicate.
            </p>
          </div>
          {onSupportDuplicate && onMarkAffectedChange && (
            <label className="inline-flex cursor-pointer items-center gap-2 text-[12px] font-medium text-foreground">
              <input
                type="checkbox"
                checked={markAffected}
                onChange={(e) => onMarkAffectedChange(e.target.checked)}
                className="h-3.5 w-3.5 rounded border-border accent-primary"
              />
              Also mark me as affected at this location
            </label>
          )}
        </div>
      </div>

      <div className="space-y-2.5">
        {candidates.map((candidate) => {
          const isSupporting = supportingId === candidate.id;

          return (
            <div
              key={candidate.id}
              className="rounded-lg border border-border bg-card p-3.5 shadow-xs space-y-3"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0 space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <Link
                      href={`/student/issues/${candidate.id}`}
                      className="text-[13.5px] font-semibold text-foreground hover:text-primary hover:underline"
                    >
                      {candidate.title}
                    </Link>
                    {candidate.status && (
                      <StatusBadge status={candidate.status as IssueStatus} />
                    )}
                  </div>
                  <p className="text-[12px] text-muted-foreground">{candidate.location}</p>
                  <p className="text-[11px] font-medium text-muted-foreground">
                    {(candidate.duplicateReasons ?? []).join(' • ')}
                    {candidate.distanceMeters != null ? ` • ${candidate.distanceMeters}m away` : ''}
                    {typeof candidate.supportVotesCount === 'number'
                      ? ` • ${candidate.supportVotesCount} vote${candidate.supportVotesCount === 1 ? '' : 's'}`
                      : ''}
                    {typeof candidate.affectedStudentsCount === 'number' && candidate.affectedStudentsCount > 0
                      ? ` • ${candidate.affectedStudentsCount} affected`
                      : ''}
                  </p>
                </div>

                <span className="shrink-0 rounded-full bg-amber-500/15 px-2.5 py-0.5 text-[11px] font-semibold text-amber-800 dark:text-amber-300 tabular-nums">
                  {candidate.duplicateScore}% match
                </span>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border/60 pt-2.5">
                {onSupportDuplicate ? (
                  <Button
                    type="button"
                    size="sm"
                    onClick={() => onSupportDuplicate(candidate.id)}
                    disabled={Boolean(supportingId) || Boolean(candidate.hasUpvoted)}
                    className="h-8 gap-1.5 text-[12px] font-semibold"
                  >
                    {isSupporting ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <ThumbsUp className="h-3.5 w-3.5" />
                    )}
                    {isSupporting
                      ? 'Adding support...'
                      : candidate.hasUpvoted
                        ? 'Already supported'
                        : 'Support existing issue instead'}
                  </Button>
                ) : null}

                <Link
                  href={`/student/issues/${candidate.id}`}
                  className="inline-flex items-center gap-1 text-[12px] font-medium text-muted-foreground transition-colors hover:text-primary"
                >
                  Inspect issue
                  <ArrowRight className="h-3 w-3" />
                </Link>
              </div>
            </div>
          );
        })}
      </div>

      <p className="text-[11.5px] text-muted-foreground">
        Different problem or separate location? Continue attaching optional photos and submit below.
      </p>
    </div>
  );
}
