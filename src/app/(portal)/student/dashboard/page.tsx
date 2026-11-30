"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import Topbar from "@/components/layout/topbar";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { StatusBadge } from "@/components/ui/status-badge";
import { IssueCard } from "@/features/issues/components/issue-card";
import { CategoryIconBadge } from "@/features/issues/components/category-icon";
import { RecentIssues } from "@/features/dashboard/components/RecentIssues";
import { OverviewMetricCard } from "@/features/dashboard/components/OverviewMetricCard";
import { VerifiedImpactFeed } from "@/features/dashboard/components/VerifiedImpactFeed";
import { CampusFixItLeaderboard } from "@/features/dashboard/components/CampusFixItLeaderboard";
import { MyBuildingsWatchCard } from "@/features/issues/components/MyBuildingsWatchCard";
import { NeedsVerificationBanner } from "@/features/issues/components/student-detail/NeedsVerificationBanner";
import { QrAssetScannerDialog } from "@/features/issues/components/QrAssetScannerDialog";
import { EmptyState } from "@/components/ui/feedback/empty-state";
import { ErrorState, InlineErrorAlert } from "@/components/ui/feedback/error-state";
import { CardSkeletonList } from "@/components/ui/feedback/loading-state";
import { PageContainer } from "@/components/layout/page-container";
import {
  PageHeader,
  PageHeaderHeading,
  PageHeaderDescription,
  PageHeaderActions,
} from "@/components/layout/page-header";
import {
  ArrowRight,
  Building2,
  CheckCircle2,
  Clock3,
  PlusCircle,
  QrCode,
} from "lucide-react";

import type { IssueLike } from "@/lib/design-system";
import { formatRelativeTime } from "@/lib/utils";
import { useUpvoteIssue } from "@/features/issues/hooks/use-upvote-issue";
import { useStudentDashboard } from "@/features/dashboard/hooks/use-student-dashboard";

export default function DashboardPage() {
  const router = useRouter();
  const [scannerOpen, setScannerOpen] = useState(false);
  const upvoteMutation = useUpvoteIssue();
  const {
    isLoading,
    isError,
    error,
    refetch,
    dashboardData,
    kpis,
    campusStats,
    recentIssues,
    trendingIssues,
    mappedRecentUpdates,
    recentlyFixed,
    awaitingVerification,
    impactSummary,
    leaderboard,
  } = useStudentDashboard();

  const campusTotal = campusStats.openIssues + campusStats.resolvedIssues;
  const campusResolutionPct = campusTotal
    ? Math.round((campusStats.resolvedIssues / campusTotal) * 100)
    : 0;

  return (
    <div className="min-h-screen bg-background">
      <Topbar />

      <PageContainer className="space-y-6">
        <PageHeader variant="banner">
          <div>
            <p className="text-[12px] font-semibold uppercase tracking-wider text-primary">
              Student Portal
            </p>
            <PageHeaderHeading className="mt-1">
              Campus Issue Tracker
            </PageHeaderHeading>
            <PageHeaderDescription>
              Submit facility requests, endorse high-impact campus priorities, and follow resolution progress.
            </PageHeaderDescription>
          </div>
          <PageHeaderActions>
            <Button
              type="button"
              variant="outline"
              onClick={() => setScannerOpen(true)}
              className="h-9 gap-1.5 border-primary/30 bg-primary/5 text-primary hover:bg-primary/10"
            >
              <QrCode className="h-4 w-4" />
              Scan Asset QR
            </Button>
            <Link href="/student/issues">
              <Button variant="outline" className="h-9">
                Browse Campus Issues
              </Button>
            </Link>
            <Link href="/student/report-issue">
              <Button className="h-9 shadow-xs">
                <PlusCircle className="mr-2 h-4 w-4" />
                Report Issue
              </Button>
            </Link>
          </PageHeaderActions>
        </PageHeader>

        {/* Student-specific metrics */}
        {isError && !dashboardData ? (
          <ErrorState
            title="Unable to load your dashboard"
            description={
              error ||
              "We could not load your student activity and campus metrics right now. Please try again."
            }
            action={
              <Button type="button" onClick={() => void refetch()}>
                Try again
              </Button>
            }
          />
        ) : (
        <>
        {isError && (
          <InlineErrorAlert
            message={
              error ||
              "Could not refresh dashboard metrics. Showing last loaded data."
            }
            onRetry={() => void refetch()}
          />
        )}
        <section aria-labelledby="student-activity-heading" className="space-y-3">
          <div className="flex items-center justify-between">
            <h2
              id="student-activity-heading"
              className="text-[13px] font-semibold uppercase tracking-wider text-muted-foreground"
            >
              Your Activity
            </h2>
            <Link
              href="/student/my-reports"
              className="inline-flex items-center gap-1 text-[12px] font-medium text-primary hover:underline"
            >
              View your submissions
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {kpis.map((kpi, index) => (
              <OverviewMetricCard
                key={kpi.label}
                metric={kpi}
                variant={index === 0 ? "mint" : "default"}
                isLoading={isLoading}
              />
            ))}
          </div>
        </section>

        {/* Needs Your Verification — 1-tap Verify Fixed + Rate or Reopen */}
        <NeedsVerificationBanner items={awaitingVerification} />

        {/* My Buildings Today — Live Status & Outage Watch */}
        <MyBuildingsWatchCard />

        {/* Recently Fixed on Campus ("You Spoke, We Fixed") */}
        <VerifiedImpactFeed
          items={recentlyFixed}
          awaitingVerification={awaitingVerification}
          isLoading={isLoading}
        />

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
          {/* Recent Campus Issues */}
          <section className="space-y-4 lg:col-span-2" aria-labelledby="recent-issues-heading">
            <div className="flex items-center justify-between">
              <div>
                <h2
                  id="recent-issues-heading"
                  className="text-[16px] font-semibold tracking-tight text-foreground"
                >
                  Recent Campus Issues
                </h2>
                <p className="text-[12px] text-muted-foreground">
                  Latest facility and maintenance reports across campus
                </p>
              </div>
              <Link
                href="/student/issues"
                className="inline-flex items-center gap-1 text-[12px] font-medium text-primary hover:underline"
              >
                View all
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>

            {upvoteMutation.isError && (
              <InlineErrorAlert
                message={
                  upvoteMutation.error instanceof Error
                    ? upvoteMutation.error.message
                    : "Failed to update vote. Please try again."
                }
                onDismiss={() => upvoteMutation.reset()}
              />
            )}

            {isLoading ? (
              <CardSkeletonList count={3} columns="grid-cols-1" />
            ) : recentIssues.length === 0 ? (
              <EmptyState
                icon={CheckCircle2}
                title="No recent issues reported"
                description="Everything looks clear across campus. Submit a report if you spot a maintenance issue."
                action={
                  <Link href="/student/report-issue">
                    <Button>Report an Issue</Button>
                  </Link>
                }
              />
            ) : (
              <div className="space-y-3">
                {recentIssues.map((issue: IssueLike) => (
                  <IssueCard
                    key={issue.id}
                    issue={issue}
                    compact
                    href={`/student/issues/${issue.id}`}
                    onUpvote={(e) => {
                      e.stopPropagation();
                      upvoteMutation.mutate(issue.id);
                    }}
                    hasUpvoted={issue.hasUpvoted}
                  />
                ))}
              </div>
            )}
          </section>

          {/* Institutional Snapshot + Priorities + Updates */}
          <div className="space-y-6">
            {/* Institution-wide overview separated cleanly from student metrics */}
            <Card className="py-0">
              <div className="flex items-center justify-between border-b border-border px-5 py-3.5">
                <div>
                  <h2 className="text-[14px] font-semibold text-foreground">
                    Campus Status
                  </h2>
                  <p className="text-[11px] text-muted-foreground">
                    Institution-wide active vs. resolved reports
                  </p>
                </div>
                <Building2 className="h-4 w-4 text-muted-foreground" aria-hidden="true" />
              </div>
              <CardContent className="p-4 space-y-3">
                {isLoading ? (
                  <div className="grid grid-cols-2 gap-3">
                    <div className="h-16 animate-pulse rounded-lg bg-secondary" />
                    <div className="h-16 animate-pulse rounded-lg bg-secondary" />
                  </div>
                ) : (
                  <>
                    <div className="grid grid-cols-2 gap-3">
                      <Link
                        href="/student/issues?status=ACTIVE"
                        className="rounded-lg border border-border bg-secondary/30 p-3 transition-colors hover:border-primary/30 hover:bg-secondary/60"
                      >
                        <div className="flex items-center gap-1.5 text-[11px] font-medium text-muted-foreground">
                          <Clock3 className="h-3.5 w-3.5 text-amber-600 dark:text-amber-400" />
                          Campus Open
                        </div>
                        <p className="mt-1 text-xl font-semibold tabular-nums text-foreground">
                          {campusStats.openIssues}
                        </p>
                      </Link>
                      <Link
                        href="/student/issues?status=RESOLVED"
                        className="rounded-lg border border-border bg-secondary/30 p-3 transition-colors hover:border-primary/30 hover:bg-secondary/60"
                      >
                        <div className="flex items-center gap-1.5 text-[11px] font-medium text-muted-foreground">
                          <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
                          Campus Resolved
                        </div>
                        <p className="mt-1 text-xl font-semibold tabular-nums text-foreground">
                          {campusStats.resolvedIssues}
                        </p>
                      </Link>
                    </div>
                    <div className="space-y-1.5 pt-1">
                      <div className="flex items-center justify-between text-[11px]">
                        <span className="text-muted-foreground">Campus resolution rate</span>
                        <span className="font-semibold tabular-nums text-foreground">
                          {campusResolutionPct}%
                        </span>
                      </div>
                      <div className="h-1.5 overflow-hidden rounded-full bg-secondary">
                        <div
                          className="h-full rounded-full bg-primary transition-all"
                          style={{ width: `${campusResolutionPct}%` }}
                        />
                      </div>
                    </div>
                  </>
                )}
              </CardContent>
            </Card>

            <CampusFixItLeaderboard
              impactScore={impactSummary.impactScore}
              rank={impactSummary.rank}
              studentsHelped={impactSummary.studentsHelped}
              badges={impactSummary.badges}
              leaderboard={leaderboard}
              isLoading={isLoading}
            />

            <RecentIssues
              title="Top Active Issues"
              subtitle="Highest impact and community-supported reports"
              emptyMessage="No active campus issues right now."
              issues={trendingIssues}
              getRouteUrl={(id) => `/student/issues/${id}`}
              isLoading={isLoading}
              headerAction={
                <Link
                  href="/student/issues?status=ACTIVE"
                  className="text-[12px] font-medium text-primary hover:underline"
                >
                  All active
                </Link>
              }
            />

            <Card className="py-0">
              <div className="border-b border-border px-5 py-4">
                <h2 className="text-[15px] font-semibold tracking-tight text-foreground">
                  Recent Updates
                </h2>
                <p className="mt-0.5 text-[12px] text-muted-foreground">
                  Latest status changes across campus
                </p>
              </div>
              <CardContent className="p-0">
                {isLoading ? (
                  <div className="divide-y divide-border/60">
                    {Array.from({ length: 3 }).map((_, idx) => (
                      <div key={idx} className="flex items-start gap-3 px-4 py-3.5">
                        <div className="h-8 w-8 animate-pulse rounded-lg bg-secondary" />
                        <div className="flex-1 space-y-2">
                          <div className="h-4 w-3/4 animate-pulse rounded bg-secondary" />
                          <div className="h-3 w-1/2 animate-pulse rounded bg-secondary" />
                        </div>
                      </div>
                    ))}
                  </div>
                ) : mappedRecentUpdates.length === 0 ? (
                  <p className="px-5 py-8 text-center text-[13px] text-muted-foreground">
                    No recent issue updates yet.
                  </p>
                ) : (
                  <ul className="divide-y divide-border/60">
                    {mappedRecentUpdates.map((update: {
                      id: string;
                      title: string;
                      category: string;
                      status: string;
                      updatedAt: string;
                      text: string;
                    }) => (
                      <li key={update.id}>
                        <Link
                          href={`/student/issues/${update.id}`}
                          className="group flex items-start gap-3 px-4 py-3 transition-colors hover:bg-secondary/50"
                        >
                          <CategoryIconBadge category={update.category} size="sm" />
                          <div className="min-w-0 flex-1">
                            <div className="flex items-start justify-between gap-2">
                              <p className="text-[13px] font-semibold leading-snug text-foreground group-hover:text-primary transition-colors">
                                {update.title}
                              </p>
                              <span className="shrink-0 text-[11px] tabular-nums text-muted-foreground">
                                {formatRelativeTime(update.updatedAt)}
                              </span>
                            </div>
                            <div className="mt-1.5 flex flex-wrap items-center gap-2">
                              <StatusBadge status={update.status} className="text-[10px] px-2 py-0.5" />
                              <span className="text-[11px] text-muted-foreground">
                                {update.text}
                              </span>
                            </div>
                          </div>
                        </Link>
                      </li>
                    ))}
                  </ul>
                )}
              </CardContent>
            </Card>
          </div>
        </div>
        </>
        )}
      </PageContainer>

      <QrAssetScannerDialog
        open={scannerOpen}
        onClose={() => setScannerOpen(false)}
        onScanSuccess={(result) => {
          setScannerOpen(false);
          router.push(result.path);
        }}
      />
    </div>
  );
}
