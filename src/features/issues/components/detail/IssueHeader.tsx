import { ArrowLeft, Calendar, MapPin, Printer } from 'lucide-react';
import Link from 'next/link';
import { formatRelativeTime } from '@/lib/utils';
import { formatIssueTicketId } from '@/lib/design-system';
import { Button } from '@/components/ui/button';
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
  onPrintWorkOrder?: () => void;
}

export function IssueHeader({ issue, backUrl, onPrintWorkOrder }: IssueHeaderProps) {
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
          {onPrintWorkOrder && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={onPrintWorkOrder}
              className="h-7 gap-1.5 px-2.5 text-[12px] font-medium"
            >
              <Printer className="h-3.5 w-3.5" />
              Print Work Order
            </Button>
          )}
        </div>
      </div>

      <div className="flex items-start gap-3.5">
        <CategoryIconBadge category={issue.category} size="lg" className="mt-0.5 shrink-0" />
        <div className="min-w-0 flex-1 space-y-1.5">
          <div className="flex flex-wrap items-center gap-2 text-[12px] text-muted-foreground">
            <span className="rounded border border-border bg-secondary/50 px-1.5 py-0.5 font-mono text-[11px] font-semibold text-foreground">
              {ticketId}
            </span>
            <span className="font-medium capitalize">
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
