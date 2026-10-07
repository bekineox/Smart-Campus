import Link from 'next/link';
import { AlertTriangle } from 'lucide-react';
import type { DuplicateCandidate } from '../../hooks/useCreateIssue';

interface DuplicateCandidatesListProps {
  candidates: DuplicateCandidate[];
}

export function DuplicateCandidatesList({ candidates }: DuplicateCandidatesListProps) {
  if (!candidates || candidates.length === 0) return null;

  return (
    <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-4 space-y-3 mb-5">
      <div className="flex items-start gap-2">
        <AlertTriangle className="mt-0.5 h-4 w-4 text-amber-600" />
        <div>
          <p className="text-[13px] font-bold text-foreground">Possible duplicate reports found</p>
          <p className="text-[12px] text-muted-foreground">
            If one of these is the same issue, open it and support/mark affected instead of creating another report.
          </p>
        </div>
      </div>
      <div className="space-y-2">
        {candidates.map((candidate) => (
          <Link
            key={candidate.id}
            href={`/student/issues/${candidate.id}`}
            className="block rounded-lg border border-border bg-card p-3 transition-colors hover:border-primary/40"
          >
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="truncate text-[13px] font-semibold text-foreground">{candidate.title}</p>
                <p className="mt-1 text-[12px] text-muted-foreground">{candidate.location}</p>
                <p className="mt-1 text-[11px] font-medium text-muted-foreground">
                  {(candidate.duplicateReasons ?? []).join(' • ')}
                  {candidate.distanceMeters != null ? ` • ${candidate.distanceMeters}m away` : ''}
                </p>
              </div>
              <span className="rounded-full bg-amber-500/15 px-2 py-0.5 text-[11px] font-bold text-amber-700">
                {candidate.duplicateScore}% match
              </span>
            </div>
          </Link>
        ))}
      </div>
      <p className="text-[11px] text-muted-foreground">
        Not the same issue? Continue and submit your new report below.
      </p>
    </div>
  );
}
