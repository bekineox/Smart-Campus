import { ArrowLeft, Calendar, MapPin } from 'lucide-react';
import Link from 'next/link';
import { formatRelativeTime } from '@/lib/utils';
import { formatIssueTicketId } from '@/lib/design-system';
import { StatusBadge } from '@/components/ui/status-badge';
import { PriorityBadge } from '@/components/ui/priority-badge';
import { ImpactLevelBadge } from '@/features/issues/components/impact-indicator';
import { CategoryIconBadge } from '@/features/issues/components/category-icon';
import type { IssueDetailData } from './types';

interface IssueHeaderProps {
  issue: Pick<
    IssueDetailData,
    'id' | 'category' | 'title' | 'location' | 'impactLevel' | 'status' | 'priority' | 'createdAt'
  >;
  backUrl: string;
}

export function IssueHeader({ issue, backUrl }: IssueHeaderProps) {
  const ticketId = formatIssueTicketId(issue.id, issue.category);

  return (
    <header className="space-y-4 border-b border-border pb-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          href={backUrl}
          className="inline-flex items-center gap-1.5 text-[13px] font-medium text-muted-foreground transition-colors hover:text-foreground"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to issues
        </Link>

        <div className="flex flex-wrap items-center gap-2">
          <StatusBadge status={issue.status} />
          {issue.priority && <PriorityBadge priority={issue.priority} />}
          <ImpactLevelBadge impactLevel={issue.impactLevel} />
        </div>
      </div>

      <div className="flex items-start gap-3.5">
        <CategoryIconBadge category={issue.category} size="lg" className="mt-0.5 shrink-0" />
        <div className="min-w-0 flex-1 space-y-1.5">
          <div className="flex flex-wrap items-center gap-2 text-[12px] text-muted-foreground">
            <span className="rounded border border-border bg-secondary/50 px-1.5 py-0.5 font-mono text-[11px] font-semibold text-foreground">
              {ticketId}
            </span>
            <span className="capitalize font-medium">
              {issue.category.replaceAll('_', ' ').toLowerCase()}
            </span>
            <span>·</span>
            <span className="inline-flex items-center gap-1 tabular-nums">
              <Calendar className="h-3.5 w-3.5" />
              Reported {formatRelativeTime(issue.createdAt)}
            </span>
          </div>

          <h1 className="text-xl font-semibold tracking-tight text-foreground sm:text-2xl">
            {issue.title}
          </h1>

          <p className="flex items-center gap-1.5 text-[13px] text-muted-foreground">
            <MapPin className="h-3.5 w-3.5 shrink-0" />
            <span>{issue.location}</span>
          </p>
        </div>
      </div>
    </header>
  );
}
