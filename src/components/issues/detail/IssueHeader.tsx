import { ArrowLeft, MapPin } from 'lucide-react';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { ImpactLevelBadge } from '@/components/issues/impact-indicator';
import type { IssueDetailData } from './types';

interface IssueHeaderProps {
  issue: Pick<IssueDetailData, 'title' | 'location' | 'impactLevel'>;
  backUrl: string;
}

export function IssueHeader({ issue, backUrl }: IssueHeaderProps) {
  return (
    <>
      <Link
        href={backUrl}
        className="inline-flex items-center gap-2 p-0 text-[13px] font-medium text-muted-foreground hover:bg-transparent hover:text-foreground mb-6 h-auto"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to issues
      </Link>

      <div className="flex flex-col gap-4 border-b border-border pb-5 lg:flex-row lg:items-start lg:justify-between">
        <div className="min-w-0">
          <p className="mb-2 text-[12px] font-semibold uppercase text-muted-foreground">
            Issue Information
          </p>
          <h1 className="text-2xl font-bold tracking-tight text-foreground">{issue.title}</h1>
          <p className="mt-2 flex items-center gap-2 text-[13px] text-muted-foreground">
            <MapPin className="h-4 w-4" />
            {issue.location}
          </p>
        </div>
        <ImpactLevelBadge impactLevel={issue.impactLevel} />
      </div>
    </>
  );
}
