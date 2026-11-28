'use client';

import { fetchWithAuth } from '@/lib/api';
import { fetchAllIssues, paginateItems } from '@/features/issues/utils/fetch-issues';
import { PaginationBar } from '@/components/ui/pagination-bar';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { Suspense, useMemo, useState } from 'react';
import Topbar from '@/components/layout/topbar';
import { PageContainer } from '@/components/layout/page-container';
import {
  PageHeader,
  PageHeaderHeading,
  PageHeaderDescription,
  PageHeaderActions,
} from '@/components/layout/page-header';
import { EmptyState } from '@/components/ui/feedback/empty-state';
import { CardSkeletonList } from '@/components/ui/feedback/loading-state';
import { Button } from '@/components/ui/button';
import { AlertTriangle, PlusCircle } from 'lucide-react';
import { cn } from '@/lib/utils';
import { IssueCard } from '@/features/issues/components/issue-card';
import { MyBuildingsWatchCard } from '@/features/issues/components/MyBuildingsWatchCard';
import {
  CAMPUS_ZONE_PRESETS,
  dedupeSavedZones,
} from '@/features/issues/utils/building-watch';
import { parseLocationHierarchy } from '@/features/issues/utils/field-route';
import type { IssueLike } from '@/lib/design-system';
import { useIssueFilters } from '@/features/issues/hooks/use-issue-filters';
import { IssueFilterBar } from '@/features/issues/components/issue-filter-bar';

type QuickTab = 'all' | 'active' | 'resolved' | 'supported';
type IssueWithUpvotes = IssueLike & { upvotes?: { userId: string }[] };

function AllIssuesPageContent() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const queryClient = useQueryClient();

  const votedOnly = searchParams.get('voted') === 'true';

  const upvoteMutation = useMutation({
    mutationFn: async (issueId: string) => {
      const response = await fetchWithAuth(`/api/issues/${issueId}/upvote`, {
        method: 'POST',
        credentials: 'include',
      });
      if (!response.ok) throw new Error('Failed to toggle upvote');
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['issues'] });
    },
  });

  const [currentPage, setCurrentPage] = useState(1);

  const { data: issues = [], isLoading } = useQuery<IssueWithUpvotes[]>({
    queryKey: ['issues'],
    queryFn: () =>
      fetchAllIssues<IssueWithUpvotes>(
        { limit: 100 },
        { onUnauthorized: () => router.push('/login') }
      ),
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

  const userId = profile?.id as string | undefined;

  const isSupportedByUser = useMemo(
    () => (issue: IssueWithUpvotes) =>
      Boolean(issue.hasUpvoted) ||
      Boolean(userId && issue.upvotes?.some((u) => u.userId === userId)),
    [userId]
  );

  const buildings = useMemo(() => {
    const discovered =
      issues
        ?.map((issue) => parseLocationHierarchy(issue.location).building)
        .filter((b) => b && b !== 'Unspecified Building') || [];
    return dedupeSavedZones([...discovered, ...CAMPUS_ZONE_PRESETS], 25);
  }, [issues]);

  const tabCounts = useMemo(() => {
    return {
      all: issues.length,
      active: issues.filter(
        (i) => i.status !== 'RESOLVED' && i.status !== 'REJECTED'
      ).length,
      resolved: issues.filter((i) => i.status === 'RESOLVED').length,
      supported: issues.filter((i) => isSupportedByUser(i)).length,
    };
  }, [issues, isSupportedByUser]);

  const { filterParams, hasActiveFilters, updateFilters, clearFilters, filteredIssues } =
    useIssueFilters(issues);

  const finalFilteredIssues = useMemo(() => {
    if (!votedOnly) return filteredIssues;
    return filteredIssues.filter((issue) => isSupportedByUser(issue));
  }, [filteredIssues, votedOnly, isSupportedByUser]);

  const paginatedIssues = useMemo(
    () => paginateItems(finalFilteredIssues, currentPage, 20),
    [finalFilteredIssues, currentPage]
  );

  const activeQuickTab: QuickTab = votedOnly
    ? 'supported'
    : filterParams.status === 'ACTIVE'
    ? 'active'
    : filterParams.status === 'RESOLVED'
    ? 'resolved'
    : 'all';

  const handleQuickTab = (tab: QuickTab) => {
    const params = new URLSearchParams(searchParams.toString());
    if (tab === 'supported') {
      params.delete('status');
      params.set('voted', 'true');
    } else {
      params.delete('voted');
      if (tab === 'all') {
        params.delete('status');
      } else if (tab === 'active') {
        params.set('status', 'ACTIVE');
      } else {
        params.set('status', 'RESOLVED');
      }
    }
    const qs = params.toString();
    router.push(qs ? `${pathname}?${qs}` : pathname);
  };

  const quickTabs: Array<{ key: QuickTab; label: string; count: number }> = [
    { key: 'all', label: 'All', count: tabCounts.all },
    { key: 'active', label: 'Active', count: tabCounts.active },
    { key: 'resolved', label: 'Resolved', count: tabCounts.resolved },
    { key: 'supported', label: 'My Supported', count: tabCounts.supported },
  ];

  const pageTitle = votedOnly
    ? 'Issues You Supported'
    : filterParams.status === 'ACTIVE'
    ? 'Open Campus Issues'
    : filterParams.status === 'RESOLVED'
    ? 'Resolved Issues'
    : 'Campus Issues';

  const pageSubtitle = votedOnly
    ? 'Issues you have upvoted across campus.'
    : 'Browse, vote, and track all reported campus maintenance requests.';

  return (
    <div className="min-h-screen bg-background">
      <Topbar title={pageTitle} subtitle={pageSubtitle} />

      <PageContainer size="narrow">
        <PageHeader>
          <div>
            <PageHeaderHeading>{pageTitle}</PageHeaderHeading>
            <PageHeaderDescription>{pageSubtitle}</PageHeaderDescription>
          </div>
          <PageHeaderActions>
            <Button onClick={() => router.push('/student/report-issue')}>
              <PlusCircle className="mr-2 h-4 w-4" />
              Report Issue
            </Button>
          </PageHeaderActions>
        </PageHeader>

        <MyBuildingsWatchCard
          compact
          activeBuildingFilter={filterParams.building}
          onSelectBuildingFilter={(zone) =>
            updateFilters({
              building:
                filterParams.building?.toLowerCase() === zone.toLowerCase()
                  ? undefined
                  : zone,
            })
          }
        />

        <div
          className="flex flex-wrap items-center gap-1.5"
          role="tablist"
          aria-label="Quick issue status filter"
        >
          {quickTabs.map((tab) => {
            const isSelected = activeQuickTab === tab.key;
            return (
              <button
                key={tab.key}
                type="button"
                role="tab"
                aria-selected={isSelected}
                onClick={() => handleQuickTab(tab.key)}
                className={cn(
                  'inline-flex items-center gap-2 rounded-lg px-3 py-1.5 text-[12.5px] font-medium transition-colors',
                  isSelected
                    ? 'bg-primary text-primary-foreground shadow-xs'
                    : 'border border-border bg-card text-muted-foreground hover:bg-accent/50 hover:text-foreground'
                )}
              >
                <span>{tab.label}</span>
                <span
                  className={cn(
                    'rounded-full px-1.5 py-0.2 text-[11px] font-semibold tabular-nums',
                    isSelected
                      ? 'bg-primary-foreground/20 text-primary-foreground'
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
          hasActiveFilters={hasActiveFilters || votedOnly}
          updateFilters={updateFilters}
          clearFilters={() => {
            clearFilters();
          }}
          buildings={buildings}
        />

        {isLoading ? (
          <CardSkeletonList count={4} columns="grid-cols-1" />
        ) : !finalFilteredIssues || finalFilteredIssues.length === 0 ? (
          <EmptyState
            icon={AlertTriangle}
            title="No matching issues"
            description="No issues found matching your selected search query or filters."
          />
        ) : (
          <div className="space-y-3">
            {paginatedIssues.items.map((issue) => (
              <IssueCard
                key={issue.id}
                issue={issue}
                compact
                href={`/student/issues/${issue.id}`}
                onUpvote={(e) => {
                  e.stopPropagation();
                  upvoteMutation.mutate(issue.id);
                }}
                hasUpvoted={isSupportedByUser(issue)}
              />
            ))}
            <PaginationBar
              page={paginatedIssues.page}
              totalPages={paginatedIssues.totalPages}
              totalItems={paginatedIssues.total}
              pageSize={20}
              onPageChange={setCurrentPage}
            />
          </div>
        )}
      </PageContainer>
    </div>
  );
}

export default function AllIssuesPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-background">
          <Topbar />
          <PageContainer size="narrow">
            <CardSkeletonList count={4} columns="grid-cols-1" />
          </PageContainer>
        </div>
      }
    >
      <AllIssuesPageContent />
    </Suspense>
  );
}
