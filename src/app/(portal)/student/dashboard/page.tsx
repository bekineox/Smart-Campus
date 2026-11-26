"use client";

import { useRouter } from "next/navigation";

import Topbar from "@/components/layout/topbar";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { IssueCard } from "@/features/issues/components/issue-card";
import { RecentIssues } from "@/features/dashboard/components/RecentIssues";
import { OverviewMetricCard } from "@/features/dashboard/components/OverviewMetricCard";
import { EmptyState } from "@/components/ui/feedback/empty-state";

import {
  PageHeader,
  PageHeaderHeading,
  PageHeaderDescription,
  PageHeaderActions,
} from "@/components/layout/page-header";
import {
  PlusCircle,
  CheckCircle2,
  Loader2,
} from "lucide-react";

import { useUpvoteIssue } from "@/features/issues/hooks/use-upvote-issue";
import { useStudentDashboard } from "@/features/dashboard/hooks/use-student-dashboard";

export default function DashboardPage() {
  const router = useRouter();

  const upvoteMutation = useUpvoteIssue();
  const {
    isLoading,
    kpis,
    recentIssues,
    trendingIssues,
    mappedRecentUpdates,
  } = useStudentDashboard();

  return (
    <div className="min-h-screen bg-background">
      <Topbar />

      <div className="mx-auto max-w-7xl space-y-8 p-6 lg:p-8">
        <PageHeader variant="banner">
          <div>
            <PageHeaderHeading className="text-primary">Welcome to Smart Campus</PageHeaderHeading>
            <PageHeaderDescription>
              Empowering students to report, track, and monitor campus issues
              with transparency and accountability.
            </PageHeaderDescription>
          </div>
          <PageHeaderActions>
            <Button
              className="h-10 shrink-0 shadow-sm"
              onClick={() => router.push("/student/report-issue")}
            >
              <PlusCircle className="mr-2 h-4 w-4" />
              Report Issue
            </Button>
          </PageHeaderActions>
        </PageHeader>

        {/* Statistics */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {kpis.map((kpi) => (
            <OverviewMetricCard
              key={kpi.label}
              metric={kpi}
              isLoading={isLoading}
            />
          ))}
        </div>

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
          {/* Recent Issues */}
          <div className="space-y-4 lg:col-span-2">
            <div className="flex items-center justify-between">
              <h2 className="text-[18px] font-bold text-foreground">
                Recent Issues
              </h2>
            </div>

            {isLoading ? (
              <div className="flex flex-col items-center justify-center rounded-lg border border-border bg-card py-24 text-muted-foreground shadow-card">
                <Loader2 className="mb-3 h-8 w-8 animate-spin" />
                <p className="text-[14px] font-medium">Loading issues...</p>
              </div>
            ) : recentIssues.length === 0 ? (
              <EmptyState
                icon={CheckCircle2}
                title="All clear"
                description="No issues reported yet. Be the first to make a difference on campus."
                action={
                  <Link href="/student/report-issue">
                    <Button className="rounded-lg">Report an Issue</Button>
                  </Link>
                }
              />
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
            <section
              className="rounded-xl border border-border bg-card p-0 shadow-card flex flex-col overflow-hidden"
              aria-labelledby="campus-pulse-heading"
            >
              <RecentIssues
                title="Top Active Issues"
                subtitle="Ranked by impact level, affected students, support votes, and recent activity."
                emptyMessage="No active campus issues right now."
                issues={trendingIssues}
                onIssueClick={(id) => router.push(`/student/issues/${id}`)}
              />
            </section>

            <section className="rounded-lg border border-border bg-card p-5 shadow-card">
              <h2 className="text-[18px] font-bold text-foreground tracking-tight">
                Recent Updates
              </h2>
              {mappedRecentUpdates.length === 0 ? (
                <p className="py-6 text-center text-[13px] text-muted-foreground">
                  No recent updates.
                </p>
              ) : (
                <ul className="mt-4 space-y-1">
                  {mappedRecentUpdates.map((update) => (
                    <li key={update.id}>
                      <Link
                        href={`/student/issues/${update.id}`}
                        className="flex items-start gap-3 rounded-lg p-3 transition-colors hover:bg-secondary/60"
                      >
                        <span className="text-lg" aria-hidden="true">
                          {update.emoji}
                        </span>
                        <div className="min-w-0">
                          <p className="truncate text-[14px] font-semibold text-foreground">
                            {update.title}
                          </p>
                          <p className="text-[12px] text-muted-foreground">
                            {update.text}
                          </p>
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
