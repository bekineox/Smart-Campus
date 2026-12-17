'use client';

import { Suspense, useMemo, useState } from 'react';
import { fetchWithAuth } from '@/lib/api';
import { fetchAllIssues, paginateItems } from '@/features/issues/utils/fetch-issues';
import { PaginationBar } from '@/components/ui/pagination-bar';
import { useQuery } from '@tanstack/react-query';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import {
  ArrowRight,
  CheckCircle2,
  PlusCircle,
  ShieldCheck,
} from 'lucide-react';
import PageTopbar from '@/components/layout/page-topbar';
import { PageContainer } from '@/components/layout/page-container';
import {
  PageHeader,
  PageHeaderHeading,
  PageHeaderDescription,
  PageHeaderActions,
} from '@/components/layout/page-header';
import { EmptyState } from '@/components/ui/feedback/empty-state';
import { ErrorState } from '@/components/ui/feedback/error-state';
import { TableSkeleton } from '@/components/ui/feedback/loading-state';
import { cn } from '@/lib/utils';
import { formatIssueTicketId, type IssueLike } from '@/lib/design-system';
import { StatusBadge } from '@/components/ui/status-badge';
import { PriorityBadge } from '@/components/ui/priority-badge';
import { CategoryIconBadge } from '@/features/issues/components/category-icon';
import type { ImpactLevel } from '@/shared';
import { ImpactSummaryBadge } from '@/features/issues/components/impact-indicator';
import {
  NeedsVerificationBanner,
  type PendingVerificationIssue,
} from '@/features/issues/components/student-detail/NeedsVerificationBanner';
import { useIssueFilters } from '@/features/issues/hooks/use-issue-filters';
import { IssueFilterBar } from '@/features/issues/components/issue-filter-bar';
import { dedupeSavedZones } from '@/features/issues/utils/building-watch';
import { parseLocationHierarchy } from '@/features/issues/utils/field-route';
import { Button } from '@/components/ui/button';

type ReportTab = 'all' | 'active' | 'verification' | 'resolved';

function MyReportsPageContent() {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<ReportTab>('all');
  const [currentPage, setCurrentPage] = useState(1);

  const {
    data: issues = [],
    isLoading: isIssuesLoading,
    isError,
    error,
    refetch,
  } = useQuery<IssueLike[]>({
    queryKey: ['issues', 'mine'],
    queryFn: () =>
      fetchAllIssues<IssueLike>(
        { scope: 'mine', limit: 100 },
        { onUnauthorized: () => router.push('/login') }
      ),
  });

  const { data: profile, isLoading: isProfileLoading } = useQuery({
    queryKey: ['profile'],
    queryFn: async () => {
      const res = await fetchWithAuth('/api/auth/profile', {
        credentials: 'include',
      });
      if (!res.ok) throw new Error('Failed to fetch profile');
      return res.json();
    },
  });

  const isLoading = isIssuesLoading || (isProfileLoading && !profile);

  const myReports = useMemo(
    () =>
      profile?.id
        ? issues.filter((issue) => issue.authorId === profile.id)
        : [],
    [issues, profile?.id]
  );

  const buildings = useMemo(() => {
    const discovered = myReports
      .map((issue) => parseLocationHierarchy(issue.location).building)
      .filter((b) => b && b !== 'Unspecified Building');
    return dedupeSavedZones(discovered, 30);
  }, [myReports]);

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

  const tabFilteredReports = useMemo(() => {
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

  const {
    filterParams,
    sortParams,
    hasActiveFilters,
    updateFilters: rawUpdateFilters,
    clearFilters: rawClearFilters,
    filteredIssues: filteredReports,
  } = useIssueFilters(tabFilteredReports, { defaultSort: 'createdAt' });

  const handleTabChange = (nextTab: ReportTab) => {
    setActiveTab(nextTab);
    setCurrentPage(1);
  };

  const updateFilters = (updates: Parameters<typeof rawUpdateFilters>[0]) => {
    setCurrentPage(1);
    rawUpdateFilters(updates);
  };

  const clearFilters = () => {
    setCurrentPage(1);
    rawClearFilters();
  };

  const paginatedReports = useMemo(
    () => paginateItems(filteredReports, currentPage, 20),
    [filteredReports, currentPage]
  );

  const pendingVerificationItems = useMemo<PendingVerificationIssue[]>(
    () =>
      myReports
        .filter((i) => i.status === 'VERIFICATION')
        .map((i) => ({
          id: i.id,
          title: i.title,
          category: i.category,
          location: i.location,
          afterImageUrl:
            (i as IssueLike & { afterImageUrl?: string | null }).afterImageUrl ?? null,
          updatedAt: i.updatedAt ? String(i.updatedAt) : null,
          departmentName: i.assignedDepartment?.name ?? null,
        })),
    [myReports]
  );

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
      <PageTopbar title="My Reports" subtitle="Track the status of issues you have reported." />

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

        <NeedsVerificationBanner
          items={pendingVerificationItems}
          onFilterPending={
            activeTab !== 'verification'
              ? () => handleTabChange('verification')
              : undefined
          }
        />

        {!isLoading && myReports.length > 0 && (
          <div className="space-y-3">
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
                    onClick={() => handleTabChange(tab.key)}
                    className={cn(
                      'inline-flex items-center gap-2 rounded-lg px-3 py-1.5 text-[12.5px] font-medium transition-colors',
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
                          ? 'bg-[var(--color-status-verification)] text-[var(--color-status-verification-fg)]'
                          : 'bg-secondary text-muted-foreground'
                      )}
                    >
                      {tab.count}
                    </span>
                  </button>
                );
              })}
            </div>

            <IssueFilterBar
              filterParams={filterParams}
              sortParams={sortParams}
              hasActiveFilters={hasActiveFilters}
              updateFilters={updateFilters}
              clearFilters={clearFilters}
              showSortFilter
              buildings={buildings.length > 0 ? buildings : undefined}
            />
          </div>
        )}

        {isLoading ? (
          <TableSkeleton rows={5} columns={6} />
        ) : isError && myReports.length === 0 ? (
          <ErrorState
            title="Unable to load your reports"
            description={
              error instanceof Error
                ? error.message
                : 'Could not fetch your submitted reports. Please try again.'
            }
            action={
              <Button type="button" onClick={() => void refetch()}>
                Try again
              </Button>
            }
          />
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
            title={hasActiveFilters ? 'No matching reports' : 'No reports in this category'}
            description={
              hasActiveFilters
                ? 'No submitted reports match your search or selected filters.'
                : 'Switch tabs above to view your other submitted reports.'
            }
            action={
              hasActiveFilters ? (
                <Button variant="outline" size="sm" onClick={clearFilters}>
                  Clear filters
                </Button>
              ) : (
                <Button variant="outline" size="sm" onClick={() => handleTabChange('all')}>
                  View all reports
                </Button>
              )
            }
          />
        ) : (
          <div className="space-y-4">
            <div className="overflow-hidden rounded-lg border border-border bg-card shadow-[inset_0_1px_0_var(--specular-edge)]">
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
                    {paginatedReports.items.map((issue) => {
                    const needsVerify = issue.status === 'VERIFICATION';
                    const href = `/student/issues/${issue.id}`;

                    return (
                      <tr
                        key={issue.id}
                        className={cn(
                          'group transition-colors',
                          needsVerify
                            ? 'bg-[var(--accent-signal-soft)]/50 hover:bg-[var(--accent-signal-soft)] dark:bg-teal-500/[0.08] dark:hover:bg-teal-500/[0.14]'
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
                                  <span className="rounded-md bg-[var(--color-status-verification)] px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-[var(--color-status-verification-fg)] dark:bg-teal-500/20 dark:text-sky-300">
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
                                className="h-8 gap-1.5 text-[12px] font-semibold"
                              >
                                <ShieldCheck className="h-3.5 w-3.5" />
                                Verify Fix
                              </Button>
                            </Link>
                          ) : (
                            <Link
                              href={href}
                              className="inline-flex items-center gap-1 rounded-lg border border-border bg-background px-2.5 py-1 text-[12px] font-medium text-foreground shadow-xs transition-colors hover:border-primary/40 hover:bg-accent/60 hover:text-accent-foreground"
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
            <PaginationBar
              page={paginatedReports.page}
              totalPages={paginatedReports.totalPages}
              totalItems={paginatedReports.total}
              pageSize={20}
              onPageChange={setCurrentPage}
              itemLabel="reports"
            />
          </div>
        )}
      </PageContainer>
    </div>
  );
}

export default function MyReportsPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-background">
          <PageTopbar title="My Reports" subtitle="Track the status of issues you have reported." />
          <PageContainer>
            <TableSkeleton rows={5} columns={6} />
          </PageContainer>
        </div>
      }
    >
      <MyReportsPageContent />
    </Suspense>
  );
}
