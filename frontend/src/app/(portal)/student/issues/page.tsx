'use client';

import { fetchWithAuth } from '@/lib/api';
import { fetchIssuesPage } from '@/features/issues/utils/fetch-issues';
import { useCampusAssets } from '@/features/issues/hooks/use-campus-assets';
import { useUpvoteIssue } from '@/features/issues/hooks/use-upvote-issue';
import { PaginationBar } from '@/components/ui/pagination-bar';
import { useQuery } from '@tanstack/react-query';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { Suspense, useMemo, useState } from 'react';
import PageTopbar from '@/components/layout/page-topbar';
import { PageContainer } from '@/components/layout/page-container';
import {
  PageHeader,
  PageHeaderHeading,
  PageHeaderDescription,
  PageHeaderActions,
} from '@/components/layout/page-header';
import { EmptyState } from '@/components/ui/feedback/empty-state';
import { ErrorState, InlineErrorAlert } from '@/components/ui/feedback/error-state';
import { CardSkeletonList } from '@/components/ui/feedback/loading-state';
import { Button, ButtonLink } from '@/components/ui/button';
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

  const votedOnly =
    searchParams.get('voted') === 'true' || pathname === '/student/saved-issues';

  const upvoteMutation = useUpvoteIssue();

  const [currentPage, setCurrentPage] = useState(1);
  const { buildings: assetBuildings } = useCampusAssets();

  const urlStatus = searchParams.get('status') || undefined;
  const urlCategory = searchParams.get('category') || undefined;
  const urlPriority = searchParams.get('priority') || undefined;
  const urlBuilding = searchParams.get('building') || undefined;
  const urlSearch = searchParams.get('search') || undefined;
  const urlSortBy = searchParams.get('sortBy') || undefined;

  const {
    data: issuesPage,
    isLoading,
    isFetching,
    isError,
    error,
    refetch,
  } = useQuery({
    queryKey: [
      'issues',
      'browse',
      currentPage,
      votedOnly,
      urlStatus,
      urlCategory,
      urlPriority,
      urlBuilding,
      urlSearch,
      urlSortBy,
    ],
    queryFn: () =>
      fetchIssuesPage<IssueWithUpvotes>(
        {
          page: currentPage,
          limit: 20,
          status: urlStatus,
          category: urlCategory,
          priority: urlPriority,
          building: urlBuilding,
          search: urlSearch,
          scope: votedOnly ? 'supported' : undefined,
          sortBy: urlSortBy,
        },
        { onUnauthorized: () => router.push('/login') }
      ),
  });

  const issues = useMemo(() => issuesPage?.data ?? [], [issuesPage?.data]);
  const meta = issuesPage?.meta ?? {
    total: issues.length,
    page: currentPage,
    limit: 20,
    totalPages: 1,
  };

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
    return dedupeSavedZones([...discovered, ...assetBuildings, ...CAMPUS_ZONE_PRESETS], 40);
  }, [issues, assetBuildings]);

  const {
    filterParams,
    sortParams,
    hasActiveFilters,
    updateFilters: rawUpdateFilters,
    clearFilters: rawClearFilters,
    filteredIssues,
  } = useIssueFilters(issues, { defaultSort: 'createdAt', serverSide: true });

  const updateFilters = (updates: Parameters<typeof rawUpdateFilters>[0]) => {
    setCurrentPage(1);
    rawUpdateFilters(updates);
  };

  const clearFilters = () => {
    setCurrentPage(1);
    rawClearFilters();
  };

  const finalFilteredIssues = useMemo(() => {
    if (!votedOnly) return filteredIssues;
    return filteredIssues.filter((issue) => isSupportedByUser(issue));
  }, [filteredIssues, votedOnly, isSupportedByUser]);

  const activeQuickTab: QuickTab = votedOnly
    ? 'supported'
    : filterParams.status === 'ACTIVE'
    ? 'active'
    : filterParams.status === 'RESOLVED'
    ? 'resolved'
    : 'all';

  const handleQuickTab = (tab: QuickTab) => {
    setCurrentPage(1);
    if (tab === 'supported') {
      router.push('/student/saved-issues');
      return;
    }
    const params = new URLSearchParams(searchParams.toString());
    params.delete('voted');
    if (tab === 'all') {
      params.delete('status');
    } else if (tab === 'active') {
      params.set('status', 'ACTIVE');
    } else {
      params.set('status', 'RESOLVED');
    }
    const qs = params.toString();
    router.push(qs ? `/student/issues?${qs}` : '/student/issues');
  };

  const quickTabs: Array<{ key: QuickTab; label: string; count?: number }> = [
    { key: 'all', label: 'All', count: activeQuickTab === 'all' ? meta.total : undefined },
    { key: 'active', label: 'Active', count: activeQuickTab === 'active' ? meta.total : undefined },
    { key: 'resolved', label: 'Resolved', count: activeQuickTab === 'resolved' ? meta.total : undefined },
    { key: 'supported', label: 'My Supported', count: activeQuickTab === 'supported' ? meta.total : undefined },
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
      <PageTopbar title={pageTitle} subtitle={pageSubtitle} />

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
                  'touch-target inline-flex items-center gap-2 rounded-lg px-3 py-1.5 text-[13px] font-medium transition-colors',
                  isSelected
                    ? 'bg-primary text-primary-foreground shadow-xs'
                    : 'border border-border bg-card text-muted-foreground hover:bg-accent/50 hover:text-foreground'
                )}
              >
                <span>{tab.label}</span>
                {tab.count !== undefined && (
                  <span
                    className={cn(
                      'rounded-full px-1.5 py-0.2 text-[12px] font-semibold tabular-nums',
                      isSelected
                        ? 'bg-primary-foreground/20 text-primary-foreground'
                        : 'bg-secondary text-muted-foreground'
                    )}
                  >
                    {tab.count}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        <IssueFilterBar
          filterParams={filterParams}
          sortParams={sortParams}
          hasActiveFilters={hasActiveFilters || votedOnly}
          updateFilters={updateFilters}
          clearFilters={() => {
            clearFilters();
          }}
          showSortFilter
          buildings={buildings}
          isBusy={isFetching}
        />

        {upvoteMutation.isError && (
          <InlineErrorAlert
            message={
              upvoteMutation.error instanceof Error
                ? upvoteMutation.error.message
                : 'Failed to update vote. Please try again.'
            }
            onDismiss={() => upvoteMutation.reset()}
          />
        )}

        {isLoading ? (
          <CardSkeletonList count={4} columns="grid-cols-1" />
        ) : isError && !issuesPage ? (
          <ErrorState
            title="Unable to load campus issues"
            description={
              error instanceof Error
                ? error.message
                : 'Could not load campus issues right now. Please try again.'
            }
            action={
              <Button type="button" onClick={() => void refetch()}>
                Try again
              </Button>
            }
          />
        ) : !finalFilteredIssues || finalFilteredIssues.length === 0 ? (
          <EmptyState
            icon={AlertTriangle}
            title="No matching issues"
            description={
              hasActiveFilters
                ? 'No issues found matching your selected search query or filters.'
                : votedOnly
                ? 'You have not supported any issues yet. Support an issue to keep track of it here.'
                : 'No issues found matching your selected search query or filters.'
            }
            action={
              hasActiveFilters ? (
                <Button type="button" variant="outline" size="sm" onClick={clearFilters}>
                  Clear filters
                </Button>
              ) : votedOnly ? (
                <ButtonLink href="/student/issues" variant="outline" size="sm">
                  Browse all issues
                </ButtonLink>
              ) : (
                <ButtonLink href="/student/report-issue" size="sm">
                  Report an Issue
                </ButtonLink>
              )
            }
          />
        ) : (
          <div className="space-y-3" aria-busy={isFetching || undefined}>
            {finalFilteredIssues.map((issue) => (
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
              page={meta.page}
              totalPages={meta.totalPages}
              totalItems={meta.total}
              pageSize={meta.limit}
              onPageChange={setCurrentPage}
              isBusy={isFetching}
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
          <PageTopbar />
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
