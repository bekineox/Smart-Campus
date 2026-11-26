'use client';

import { useMemo, useState } from 'react';
import { fetchWithAuth } from '@/lib/api';
import { useQuery } from '@tanstack/react-query';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import {
  ArrowRight,
  CheckCircle2,
  PlusCircle,
  ShieldAlert,
  ShieldCheck,
} from 'lucide-react';
import Topbar from '@/components/layout/topbar';
import { PageContainer } from '@/components/layout/page-container';
import {
  PageHeader,
  PageHeaderHeading,
  PageHeaderDescription,
  PageHeaderActions,
} from '@/components/layout/page-header';
import { EmptyState } from '@/components/ui/feedback/empty-state';
import { TableSkeleton } from '@/components/ui/feedback/loading-state';
import { cn } from '@/lib/utils';
import { formatIssueTicketId, type IssueLike } from '@/lib/design-system';
import { StatusBadge } from '@/components/ui/status-badge';
import { PriorityBadge } from '@/components/ui/priority-badge';
import { CategoryIconBadge } from '@/features/issues/components/category-icon';
import type { ImpactLevel } from '@/shared';
import { ImpactSummaryBadge } from '@/features/issues/components/impact-indicator';
import { Button } from '@/components/ui/button';

type ReportTab = 'all' | 'active' | 'verification' | 'resolved';

export default function MyReportsPage() {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<ReportTab>('all');

  const { data: issues = [], isLoading } = useQuery<IssueLike[]>({
    queryKey: ['issues'],
    queryFn: async () => {
      const response = await fetchWithAuth('/api/issues', {
        credentials: 'include',
      });
      if (!response.ok) {
        if (response.status === 401) {
          router.push('/login');
        }
        throw new Error('Failed to fetch');
      }
      const { data } = await response.json();
      return data;
    },
  });

  const { data: profile } = useQuery({
    queryKey: ['profile'],
    queryFn: async () => {
      const res = await fetchWithAuth('/api/auth/profile', {
        credentials: 'include',
      });
      if (!res.ok) throw new Error('Failed to fetch profile');
      return res.json();
    },
  });

  const myReports = useMemo(
    () => issues.filter((issue) => issue.authorId === profile?.id),
    [issues, profile?.id]
  );

  const counts = useMemo(() => {
    const active = myReports.filter(
      (i) => i.status !== 'RESOLVED' && i.status !== 'REJECTED'
    ).length;
    const verification = myReports.filter((i) => i.status === 'VERIFICATION').length;
    const resolved = myReports.filter((i) => i.status === 'RESOLVED').length;
    return {
      all: myReports.length,
      active,
      verification,
      resolved,
    };
  }, [myReports]);

  const filteredReports = useMemo(() => {
    switch (activeTab) {
      case 'active':
        return myReports.filter(
          (i) => i.status !== 'RESOLVED' && i.status !== 'REJECTED'
        );
      case 'verification':
        return myReports.filter((i) => i.status === 'VERIFICATION');
      case 'resolved':
        return myReports.filter((i) => i.status === 'RESOLVED');
      default:
        return myReports;
    }
  }, [myReports, activeTab]);

  const tabs: Array<{ key: ReportTab; label: string; count: number; highlight?: boolean }> = [
    { key: 'all', label: 'All', count: counts.all },
    { key: 'active', label: 'Active', count: counts.active },
    {
      key: 'verification',
      label: 'Needs Your Verification',
      count: counts.verification,
      highlight: counts.verification > 0,
    },
    { key: 'resolved', label: 'Resolved', count: counts.resolved },
  ];

  return (
    <div className="min-h-screen bg-background">
      <Topbar title="My Reports" subtitle="Track the status of issues you have reported." />

      <PageContainer>
        <PageHeader>
          <div>
            <PageHeaderHeading>My Reports</PageHeaderHeading>
            <PageHeaderDescription>
              Track the status, resolution progress, and verification requests for issues you submitted.
            </PageHeaderDescription>
          </div>
          <PageHeaderActions>
            <Link href="/student/report-issue">
              <Button>
                <PlusCircle className="mr-2 h-4 w-4" />
                Report Issue
              </Button>
            </Link>
          </PageHeaderActions>
        </PageHeader>

        {counts.verification > 0 && activeTab !== 'verification' && (
          <div className="flex flex-col gap-3 rounded-lg border border-sky-500/30 bg-sky-500/[0.07] p-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-start gap-3">
              <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-sky-600/15 text-sky-700">
                <ShieldAlert className="h-4 w-4" />
              </div>
              <div>
                <p className="text-[13.5px] font-semibold text-foreground">
                  {counts.verification} issue{counts.verification === 1 ? ' is' : 's are'} waiting for your verification
                </p>
                <p className="mt-0.5 text-[12px] text-muted-foreground">
                  Review completion proof and confirm whether the fix resolved the problem.
                </p>
              </div>
            </div>
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={() => setActiveTab('verification')}
              className="shrink-0 border-sky-500/30 bg-card text-sky-700 hover:bg-sky-500/10 hover:text-sky-800"
            >
              Show pending verifications
            </Button>
          </div>
        )}

        {!isLoading && myReports.length > 0 && (
          <div
            className="flex flex-wrap items-center gap-1.5 border-b border-border pb-3"
            role="tablist"
            aria-label="Filter your reports by status"
          >
            {tabs.map((tab) => {
              const isSelected = activeTab === tab.key;
              return (
                <button
                  key={tab.key}
                  type="button"
                  role="tab"
                  aria-selected={isSelected}
                  onClick={() => setActiveTab(tab.key)}
                  className={cn(
                    'inline-flex items-center gap-2 rounded-md px-3 py-1.5 text-[12.5px] font-medium transition-colors',
                    isSelected
                      ? 'bg-primary text-primary-foreground shadow-xs'
                      : 'border border-border bg-card text-muted-foreground hover:bg-secondary/60 hover:text-foreground'
                  )}
                >
                  <span>{tab.label}</span>
                  <span
                    className={cn(
                      'rounded-full px-1.5 py-0.2 text-[11px] font-semibold tabular-nums',
                      isSelected
                        ? 'bg-primary-foreground/20 text-primary-foreground'
                        : tab.highlight
                        ? 'bg-sky-500/15 text-sky-700'
                        : 'bg-secondary text-muted-foreground'
                    )}
                  >
                    {tab.count}
                  </span>
                </button>
              );
            })}
          </div>
        )}

        {isLoading ? (
          <TableSkeleton rows={5} columns={6} />
        ) : myReports.length === 0 ? (
          <EmptyState
            icon={CheckCircle2}
            title="No reports yet"
            description="You haven't reported any issues yet. When you do, they will appear here."
            action={
              <Link href="/student/report-issue">
                <Button className="rounded-lg">Report an Issue</Button>
              </Link>
            }
          />
        ) : filteredReports.length === 0 ? (
          <EmptyState
            icon={CheckCircle2}
            title="No reports in this category"
            description="Switch tabs above to view your other submitted reports."
            action={
              <Button variant="outline" size="sm" onClick={() => setActiveTab('all')}>
                View all reports
              </Button>
            }
          />
        ) : (
          <div className="overflow-hidden rounded-lg border border-border bg-card shadow-xs">
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-left">
                <thead>
                  <tr className="border-b border-border bg-secondary/35 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                    <th className="py-3 pl-5 pr-3">Issue</th>
                    <th className="px-3 py-3 whitespace-nowrap">Priority</th>
                    <th className="px-3 py-3 whitespace-nowrap">Status</th>
                    <th className="px-3 py-3 whitespace-nowrap">Department</th>
                    <th className="px-3 py-3 whitespace-nowrap">Impact</th>
                    <th className="px-3 py-3 whitespace-nowrap">Created</th>
                    <th className="py-3 pl-3 pr-5 text-right whitespace-nowrap">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border/60 text-[13px]">
                  {filteredReports.map((issue) => {
                    const needsVerify = issue.status === 'VERIFICATION';
                    const href = `/student/issues/${issue.id}`;

                    return (
                      <tr
                        key={issue.id}
                        className={cn(
                          'group transition-colors',
                          needsVerify
                            ? 'bg-sky-500/[0.04] hover:bg-sky-500/[0.08]'
                            : 'hover:bg-secondary/30'
                        )}
                      >
                        <td className="min-w-[260px] py-3.5 pl-5 pr-3">
                          <div className="flex items-center gap-3">
                            <CategoryIconBadge category={issue.category} size="sm" />
                            <div className="min-w-0">
                              <div className="flex items-center gap-2">
                                <span className="font-mono text-[11px] font-semibold text-muted-foreground">
                                  {formatIssueTicketId(issue.id, issue.category)}
                                </span>
                                {needsVerify && (
                                  <span className="rounded bg-sky-500/15 px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-sky-700">
                                    Verify Fix
                                  </span>
                                )}
                              </div>
                              <Link
                                href={href}
                                className="mt-0.5 block max-w-md truncate text-[13.5px] font-semibold text-foreground group-hover:text-primary hover:underline"
                              >
                                {issue.title}
                              </Link>
                            </div>
                          </div>
                        </td>

                        <td className="px-3 py-3.5 whitespace-nowrap">
                          <PriorityBadge priority={issue.priority} />
                        </td>

                        <td className="px-3 py-3.5 whitespace-nowrap">
                          <StatusBadge status={issue.status} />
                        </td>

                        <td className="px-3 py-3.5 text-[12.5px] text-muted-foreground whitespace-nowrap">
                          {issue.assignedDepartment?.name ?? 'Pending Routing'}
                        </td>

                        <td className="px-3 py-3.5 whitespace-nowrap">
                          {(issue.affectedStudentsCount ?? 0) > 0 ? (
                            <ImpactSummaryBadge
                              affectedStudentsCount={issue.affectedStudentsCount!}
                              impactLevel={(issue.impactLevel ?? 'LOW') as ImpactLevel}
                            />
                          ) : (
                            <span className="text-[12px] text-muted-foreground">—</span>
                          )}
                        </td>

                        <td className="px-3 py-3.5 font-mono text-[11.5px] text-muted-foreground whitespace-nowrap tabular-nums">
                          {new Date(issue.createdAt).toLocaleDateString(undefined, {
                            year: 'numeric',
                            month: 'short',
                            day: 'numeric',
                          })}
                        </td>

                        <td className="py-3.5 pl-3 pr-5 text-right whitespace-nowrap">
                          {needsVerify ? (
                            <Link href={href}>
                              <Button
                                size="sm"
                                className="h-8 gap-1.5 bg-sky-600 text-[12px] font-semibold text-white hover:bg-sky-700"
                              >
                                <ShieldCheck className="h-3.5 w-3.5" />
                                Verify Fix
                              </Button>
                            </Link>
                          ) : (
                            <Link
                              href={href}
                              className="inline-flex items-center gap-1 rounded-md border border-border bg-background px-2.5 py-1 text-[12px] font-medium text-foreground shadow-xs transition-colors hover:border-primary/40 hover:bg-primary/5 hover:text-primary"
                            >
                              Open
                              <ArrowRight className="h-3 w-3" />
                            </Link>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </PageContainer>
    </div>
  );
}
