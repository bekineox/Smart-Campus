import { ArrowLeft, Calendar, MapPin, Pencil, Printer, Trash2 } from 'lucide-react';
import Link from 'next/link';
import { formatRelativeTime } from '@/lib/utils';
import { formatIssueTicketId } from '@/lib/design-system';
import { Button } from '@/components/ui/button';
import { StatusBadge } from '@/components/ui/status-badge';
import { PriorityBadge } from '@/components/ui/priority-badge';
import { WorkBlockerBadge } from '@/features/issues/components/WorkBlockerBadge';
import type { IssueDetailData } from './types';

interface IssueHeaderProps {
  issue: Pick<
    IssueDetailData,
    'id' | 'category' | 'title' | 'location' | 'impactLevel' | 'status' | 'priority' | 'createdAt' | 'blocker'
  >;
  backUrl: string;
  onPrintWorkOrder?: () => void;
  onRequestEdit?: () => void;
  onRequestDelete?: () => void;
  isDeleting?: boolean;
}

export function IssueHeader({
  issue,
  backUrl,
  onPrintWorkOrder,
  onRequestEdit,
  onRequestDelete,
  isDeleting = false,
}: IssueHeaderProps) {
  const ticketId = formatIssueTicketId(issue.id, issue.category);

  return (
    <header className="space-y-3 border-b border-border pb-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          href={backUrl}
          className="touch-target inline-flex items-center gap-1.5 text-[13px] font-medium text-muted-foreground transition-colors hover:text-foreground"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to issues
        </Link>

        <div className="flex flex-wrap items-center gap-2">
          <StatusBadge status={issue.status} />
          {issue.priority && <PriorityBadge priority={issue.priority} />}
          {issue.blocker && <WorkBlockerBadge blocker={issue.blocker} showEta />}
          {onPrintWorkOrder && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={onPrintWorkOrder}
              className="h-7 gap-1.5 px-2.5 text-[12px] font-medium text-muted-foreground hover:text-foreground"
            >
              <Printer className="h-3.5 w-3.5" />
              Print Work Order
            </Button>
          )}
          {onRequestEdit && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={onRequestEdit}
              className="h-7 gap-1.5 px-2.5 text-[12px] font-medium text-muted-foreground hover:text-foreground"
            >
              <Pencil className="h-3.5 w-3.5" />
              Edit Details
            </Button>
          )}
          {onRequestDelete && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={isDeleting}
              onClick={onRequestDelete}
              className="h-7 gap-1.5 border-destructive/30 px-2.5 text-[12px] font-medium text-destructive hover:bg-destructive/10 hover:text-destructive"
            >
              <Trash2 className="h-3.5 w-3.5" />
              Delete Ticket
            </Button>
          )}
        </div>
      </div>

      <div className="space-y-1.5">
        <div className="flex flex-wrap items-center gap-2 text-[12px] text-muted-foreground">
          <span className="font-mono font-semibold text-foreground">{ticketId}</span>
          <span>·</span>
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
    </header>
  );
}
