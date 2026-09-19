'use client';

import { fetchWithAuth } from '@/lib/api';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import Topbar from '@/components/layout/topbar';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { IssueCard } from '@/features/issues/components/issue-card';
import { OverviewMetricCard } from '@/features/dashboard/components/OverviewMetricCard';
import {
  ISSUE_CATEGORY_EMOJI,
  IMPACT_LEVEL_STYLES,
  type IssueLike,
} from '@/lib/design-system';
import type { ImpactLevel } from '@/shared';
import { cn } from '@/lib/utils';
import { StatusBadge } from '@/components/ui/status-badge';
import { PageHeader, PageHeaderHeading, PageHeaderDescription, PageHeaderActions } from '@/components/layout/page-header';
import {
  PlusCircle,
  AlertTriangle,
  CheckCircle2,
  BarChart3,
  ThumbsUp,
  Loader2,
  TrendingUp,
} from 'lucide-react';

const OPEN_STATUSES = ['REPORTED', 'ASSIGNED', 'IN_PROGRESS', 'VERIFICATION'];

export default function DashboardPage() {
  const router = useRouter();
  const queryClient = useQueryClient();

  const upvoteMutation = useMutation({
    mutationFn: async (issueId: string) => {
      const response = await fetchWithAuth(`/api/issues/${issueId}/upvote`, {
        method: 'POST',
      });
      if (!response.ok) throw new Error('Failed to toggle upvote');
      return response.json();
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['issues'] }),
  });

  const { data: dashboardData, isLoading } = useQuery({
    queryKey: ['student-dashboard'],
    queryFn: async () => {
      const response = await fetchWithAuth('/api/dashboard/student');
      if (!response.ok) {
        if (response.status === 401) {
          router.push('/login');
        }
        throw new Error('Failed to fetch dashboard data');
      }
      return response.json();
    },
  });

  const { data: profile } = useQuery({
    queryKey: ['profile'],
    queryFn: async () => {
      const res = await fetchWithAuth('/api/auth/profile');
      if (!res.ok) throw new Error('Failed to fetch profile');
      return res.json();
    },
  });

  const { stats, recentIssues = [], recentUpdates = [], trendingIssues = [] } = dashboardData || { stats: {} };

  const myReports = stats.myReports || 0;
  const openIssues = stats.openIssues || 0;
  const resolvedIssues = stats.resolvedIssues || 0;
  const votesContributed = stats.votesContributed || 0;

  const kpis = [
    {
      label: 'Issues Reported',
      value: myReports,
      subtitle: 'Your submissions',
      icon: BarChart3,
      color: 'text-primary',
      bg: 'bg-primary/10',
      href: '/student/my-reports',
    },
    {
      label: 'Open Issues',
      value: openIssues,
      subtitle: 'Campus-wide active',
      icon: AlertTriangle,
      color: 'text-[#F59E0B]',
      bg: 'bg-[#FEF3C7]',
      href: '/student/issues?status=open',
    },
    {
      label: 'Resolved Issues',
      value: resolvedIssues,
      subtitle: 'Successfully closed',
      icon: CheckCircle2,
      color: 'text-[#16A34A]',
      bg: 'bg-[#DCFCE7]',
      href: '/student/issues?status=RESOLVED',
    },
    {
      label: 'Votes Contributed',
      value: votesContributed,
      subtitle: 'Issues you supported',
      icon: ThumbsUp,
      color: 'text-teal',
      bg: 'bg-teal/10',
      href: '/student/issues?voted=true',
    },
  ];

  const hour = new Date().getHours();
  const greeting = hour < 12 ? 'Good morning' : hour < 18 ? 'Good afternoon' : 'Good evening';
  const firstName = profile?.name?.split(' ')[0] ?? 'Student';

  const mappedRecentUpdates = recentUpdates
    .map((issue: IssueLike) => {
      let text = 'Recently reported';
      if (issue.status === 'RESOLVED') text = 'Marked as resolved';
      else if (issue.status === 'IN_PROGRESS') text = 'Status changed to in progress';
      else if (issue.assignedDepartment?.name) text = `Assigned to ${issue.assignedDepartment.name}`;

      return {
        id: issue.id,
        title: issue.title,
        emoji: ISSUE_CATEGORY_EMOJI[issue.category] ?? '📋',
        text,
      };
    });

  return (
    <div className="min-h-screen bg-background">
      <Topbar
        title={`${greeting}, ${firstName}`}
        subtitle="Report campus issues, track progress, and help departments prioritize."
      />

      <div className="mx-auto max-w-7xl space-y-8 p-6 lg:p-8">
        <PageHeader>
          <div>
            <PageHeaderHeading>Welcome to Smart Campus</PageHeaderHeading>
            <PageHeaderDescription>
              Empowering students to report, track, and monitor campus issues with transparency
              and accountability.
            </PageHeaderDescription>
          </div>
          <PageHeaderActions>
            <Button
              className="h-10 shrink-0 shadow-sm"
              onClick={() => router.push('/student/report-issue')}
            >
              <PlusCircle className="mr-2 h-4 w-4" />
              Report Issue
            </Button>
          </PageHeaderActions>
        </PageHeader>

        {/* Statistics */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {kpis.map((kpi) => (
            <OverviewMetricCard key={kpi.label} metric={kpi} isLoading={isLoading} />
          ))}
        </div>

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
          {/* Recent Issues */}
          <div className="space-y-4 lg:col-span-2">
            <div className="flex items-center justify-between">
              <h2 className="text-[18px] font-bold text-foreground">Recent Issues</h2>
            </div>

            {isLoading ? (
              <div className="flex flex-col items-center justify-center rounded-lg border border-border bg-card py-24 text-muted-foreground shadow-card">
                <Loader2 className="mb-3 h-8 w-8 animate-spin" />
                <p className="text-[14px] font-medium">Loading issues...</p>
              </div>
            ) : recentIssues.length === 0 ? (
              <div className="flex flex-col items-center rounded-lg border border-border bg-card py-24 text-center shadow-card">
                <CheckCircle2 className="mb-4 h-10 w-10 text-[#16A34A]" />
                <h3 className="text-[18px] font-bold text-foreground">All clear</h3>
                <p className="mt-2 max-w-xs text-[14px] text-muted-foreground">
                  No issues reported yet. Be the first to make a difference on campus.
                </p>
                <Link href="/student/report-issue" className="mt-6">
                  <Button className="rounded-lg">Report an Issue</Button>
                </Link>
              </div>
            ) : (
              <div className="space-y-3">
                {recentIssues.map((issue) => (
                  <IssueCard
                    key={issue.id}
                    issue={issue}
                    compact
                    onClick={() => router.push(`/student/issues/${issue.id}`)}
                    onUpvote={(e) => {
                      e.stopPropagation();
                      upvoteMutation.mutate(issue.id);
                    }}
                    hasUpvoted={issue.hasUpvoted}
                  />
                ))}
              </div>
            )}
          </div>

          {/* Sidebar widgets */}
          <div className="space-y-6">
            <section className="rounded-xl border border-border bg-card p-5 shadow-card" aria-labelledby="campus-pulse-heading">
              <div className="mb-4 flex items-center justify-between gap-3">
                <div>
                  <p className="text-[12px] font-semibold uppercase tracking-wide text-muted-foreground">
                    Campus Pulse
                  </p>
                  <h2 id="campus-pulse-heading" className="text-[18px] font-bold text-foreground">
                    Top Active Issues
                  </h2>
                </div>
                <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary/10">
                  <TrendingUp className="h-4 w-4 text-primary" aria-hidden="true" />
                </div>
              </div>

              {trendingIssues.length === 0 ? (
                <p className="py-6 text-center text-[13px] text-muted-foreground">
                  No active campus issues right now.
                </p>
              ) : (
                <ol className="space-y-3">
                  {trendingIssues.map((issue: IssueLike, index: number) => {
                    const emoji = ISSUE_CATEGORY_EMOJI[issue.category] ?? '📋';
                    const impact = IMPACT_LEVEL_STYLES[(issue.impactLevel ?? 'LOW') as ImpactLevel];

                    return (
                      <li key={issue.id}>
                        <Link
                          href={`/student/issues/${issue.id}`}
                          className="flex items-start gap-3 rounded-lg border border-transparent p-3 transition-colors hover:border-border hover:bg-secondary/50"
                        >
                          <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-secondary text-[13px] font-bold text-primary">
                            {index + 1}
                          </span>
                          <div className="min-w-0 flex-1 space-y-1.5">
                            <div className="flex items-center gap-2">
                              <span className="text-base" aria-hidden="true">{emoji}</span>
                              <p className="truncate text-[14px] font-semibold text-foreground">{issue.title}</p>
                            </div>
                            <div className="flex flex-wrap items-center gap-2">
                              <span
                                className={cn(
                                  'inline-flex rounded-full border px-2 py-0.5 text-[10px] font-semibold',
                                  impact.bg,
                                  impact.text,
                                  impact.border
                                )}
                              >
                                {impact.label}
                              </span>
                              <StatusBadge status={issue.status} />
                              {(issue.affectedStudentsCount ?? 0) > 0 && (
                                <span className="text-[11px] font-medium text-secondary-foreground">
                                  🙋 {issue.affectedStudentsCount} affected
                                </span>
                              )}
                            </div>
                          </div>
                        </Link>
                      </li>
                    );
                  })}
                </ol>
              )}

              <p className="mt-4 border-t border-border pt-3 text-[11px] text-muted-foreground">
                Ranked by impact level, affected students, support votes, and recent activity.
              </p>
            </section>

            <section className="rounded-lg border border-border bg-card p-5 shadow-card">
              <h2 className="text-[18px] font-bold text-foreground tracking-tight">Recent Updates</h2>
              {mappedRecentUpdates.length === 0 ? (
                <p className="py-6 text-center text-[13px] text-muted-foreground">No recent updates.</p>
              ) : (
                <ul className="mt-4 space-y-1">
                  {mappedRecentUpdates.map((update) => (
                    <li key={update.id}>
                      <Link
                        href={`/student/issues/${update.id}`}
                        className="flex items-start gap-3 rounded-lg p-3 transition-colors hover:bg-secondary/60"
                      >
                        <span className="text-lg" aria-hidden="true">{update.emoji}</span>
                        <div className="min-w-0">
                          <p className="truncate text-[14px] font-semibold text-foreground">{update.title}</p>
                          <p className="text-[12px] text-muted-foreground">{update.text}</p>
                        </div>
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          </div>
        </div>
      </div>
    </div>
  );
}
