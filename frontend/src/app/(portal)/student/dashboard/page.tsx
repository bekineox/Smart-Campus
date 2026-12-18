"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import PageTopbar from "@/components/layout/page-topbar";
import { Button, ButtonLink } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { StatusBadge } from "@/components/ui/status-badge";
import { IssueCard } from "@/features/issues/components/issue-card";
import { CategoryIconBadge } from "@/features/issues/components/category-icon";
import { RecentIssues } from "@/features/dashboard/components/RecentIssues";
import { KpiStrip } from "@/features/dashboard/components/KpiStrip";
import { NextActionHero } from "@/features/dashboard/components/NextActionHero";
import { DashboardSectionTabs } from "@/features/dashboard/components/DashboardSectionTabs";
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
  ShieldCheck,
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

  const kpiItems = kpis.map((kpi, idx) => ({
    label: kpi.label,
    value: kpi.value,
    subtitle: kpi.subtitle,
    icon: kpi.icon,
    iconClassName: idx === 0 ? "text-[var(--accent-signal)]" : kpi.color,
    href: kpi.href,
  }));

  const pendingVerification = awaitingVerification[0];
  const pendingCount = awaitingVerification.length;
  const pendingLocation = [
    pendingVerification?.location,
    pendingVerification?.departmentName,
  ]
    .filter(Boolean)
    .join(" · ");

  return (
    <div className="min-h-screen">
      <PageTopbar />

      <PageContainer>
        <PageHeader>
          <div>
            <p className="font-mono text-[12px] font-medium uppercase tracking-wider text-[var(--accent-signal-foreground)]">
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
              variant="accent"
              size="sm"
              onClick={() => setScannerOpen(true)}
            >
              <QrCode className="h-3.5 w-3.5" />
              Scan Asset QR
            </Button>
            <ButtonLink href="/student/issues" variant="outline" size="sm">Browse Campus Issues</ButtonLink>
            <ButtonLink href="/student/report-issue" size="sm">
              <PlusCircle className="h-3.5 w-3.5" />
              Report Issue
            </ButtonLink>
          </PageHeaderActions>
        </PageHeader>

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

        {pendingVerification ? (
          <NextActionHero
            eyebrow="Next action · Needs your verification"
            title={
              pendingCount === 1
                ? `${pendingVerification.title} is ready for your verification`
                : `${pendingVerification.title} and ${pendingCount - 1} more need your verification`
            }
            description={
              pendingCount === 1
                ? `${pendingLocation || "Campus facilities"} marked this repair complete. Confirm the fix or reopen it if the issue persists.`
                : `Start with "${pendingVerification.title}"${pendingLocation ? ` (${pendingLocation})` : ""}. Confirm each repair or reopen it if the issue persists.`
            }
            icon={ShieldCheck}
            tone="accent"
            isLoading={isLoading}
            primaryAction={{
              label: "Review & verify",
              href: `/student/issues/${pendingVerification.id}`,
              icon: ShieldCheck,
            }}
            secondaryAction={{
              label: "My reports",
              href: "/student/my-reports",
            }}
            meta={
              <>
                <StatusBadge status="VERIFICATION" />
                {pendingVerification.updatedAt && (
                  <span className="text-[12px] text-muted-foreground">
                    Completed {formatRelativeTime(pendingVerification.updatedAt)}
                  </span>
                )}
                {pendingCount > 1 && (
                  <span className="text-[12px] text-muted-foreground">
                    {pendingCount - 1} more awaiting verification
                  </span>
                )}
              </>
            }
          />
        ) : (
          <NextActionHero
            eyebrow="Next action"
            title="No fixes are waiting for your verification"
            description="Everything you reported is either still in progress or already verified. Check your open reports or submit a new issue you spot around campus."
            icon={CheckCircle2}
            tone={isLoading ? "accent" : "clear"}
            isLoading={isLoading}
            primaryAction={{
              label: "Report an issue",
              href: "/student/report-issue",
              icon: PlusCircle,
            }}
            secondaryAction={{
              label: "My reports",
              href: "/student/my-reports",
            }}
          />
        )}

        <section aria-labelledby="student-activity-heading" className="space-y-2.5">
          <div className="flex items-center justify-between">
            <h2
              id="student-activity-heading"
              className="font-mono text-[12px] font-medium uppercase tracking-wider text-muted-foreground"
            >
              Your Activity
            </h2>
            <Link
              href="/student/my-reports"
              className="inline-flex items-center gap-1 text-[12px] font-medium text-[var(--accent-signal-foreground)] hover:underline"
            >
              View your submissions
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
          <KpiStrip items={kpiItems} isLoading={isLoading} columnsClassName="sm:grid-cols-2 lg:grid-cols-4" />
        </section>

        <DashboardSectionTabs
          ariaLabel="Student dashboard sections"
          defaultTabId="campus-feed"
          tabs={[
            {
              id: "campus-feed",
              label: "Campus feed",
              content: (
                <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
                  <section className="space-y-3.5 lg:col-span-2" aria-labelledby="recent-issues-heading">
                    <div className="flex items-center justify-between">
                      <div>
                        <h2
                          id="recent-issues-heading"
                          className="text-[15px] font-semibold tracking-tight text-foreground"
                        >
                          Recent Campus Issues
                        </h2>
                        <p className="text-[12px] text-muted-foreground">
                          Latest facility and maintenance reports across campus
                        </p>
                      </div>
                      <Link
                        href="/student/issues"
                        className="inline-flex items-center gap-1 text-[12px] font-medium text-[var(--accent-signal-foreground)] hover:underline"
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
                          <ButtonLink href="/student/report-issue" size="sm">Report an Issue</ButtonLink>
                        }
                      />
                    ) : (
                      <div className="space-y-2.5">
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

                  <div className="space-y-5">
                    <Card className="py-0" elevation="primary">
                      <div className="flex items-center justify-between border-b border-border px-4 py-3.5">
                        <div>
                          <h2 className="text-[14px] font-semibold text-foreground">
                            Campus Status
                          </h2>
                          <p className="text-[12px] text-muted-foreground">
                            Institution-wide active vs. resolved reports
                          </p>
                        </div>
                        <Building2 className="h-4 w-4 text-muted-foreground" aria-hidden="true" />
                      </div>
                      <CardContent className="space-y-3 p-4">
                        {isLoading ? (
                          <div className="grid grid-cols-2 gap-3">
                            <div className="h-16 animate-pulse rounded-md bg-muted" />
                            <div className="h-16 animate-pulse rounded-md bg-muted" />
                          </div>
                        ) : (
                          <>
                            <div className="elevation-nested grid grid-cols-2 divide-x divide-border overflow-hidden rounded-lg">
                              <Link
                                href="/student/issues?status=ACTIVE"
                                className="p-3 transition-colors hover:bg-[var(--surface-hover)]"
                              >
                                <div className="flex items-center gap-1.5 text-[12px] font-medium text-muted-foreground">
                                  <Clock3 className="h-3.5 w-3.5 text-[var(--color-status-progress-fg)]" />
                                  Campus Open
                                </div>
                                <p className="mt-1 font-mono text-xl font-semibold tabular-nums text-foreground">
                                  {campusStats.openIssues}
                                </p>
                              </Link>
                              <Link
                                href="/student/issues?status=RESOLVED"
                                className="p-3 transition-colors hover:bg-[var(--surface-hover)]"
                              >
                                <div className="flex items-center gap-1.5 text-[12px] font-medium text-muted-foreground">
                                  <CheckCircle2 className="h-3.5 w-3.5 text-[var(--color-status-resolved-fg)]" />
                                  Campus Resolved
                                </div>
                                <p className="mt-1 font-mono text-xl font-semibold tabular-nums text-foreground">
                                  {campusStats.resolvedIssues}
                                </p>
                              </Link>
                            </div>
                            <div className="space-y-1.5 pt-1">
                              <div className="flex items-center justify-between text-[12px]">
                                <span className="text-muted-foreground">Campus resolution rate</span>
                                <span className="font-mono font-semibold tabular-nums text-foreground">
                                  {campusResolutionPct}%
                                </span>
                              </div>
                              <div className="h-1.5 overflow-hidden rounded-full bg-secondary">
                                <div
                                  className="h-full rounded-full bg-[var(--accent-signal)] transition-all"
                                  style={{ width: `${campusResolutionPct}%` }}
                                />
                              </div>
                            </div>
                          </>
                        )}
                      </CardContent>
                    </Card>

                    <Card className="py-0" elevation="primary">
                      <div className="border-b border-border px-4 py-3.5">
                        <h2 className="text-[14px] font-semibold tracking-tight text-foreground">
                          Recent Updates
                        </h2>
                        <p className="mt-0.5 text-[12px] text-muted-foreground">
                          Latest status changes across campus
                        </p>
                      </div>
                      <CardContent className="p-0">
                        {isLoading ? (
                          <div className="divide-y divide-border">
                            {Array.from({ length: 3 }).map((_, idx) => (
                              <div key={idx} className="flex items-start gap-3 px-4 py-3">
                                <div className="h-8 w-8 animate-pulse rounded-md bg-muted" />
                                <div className="flex-1 space-y-2">
                                  <div className="h-3.5 w-3/4 animate-pulse rounded bg-muted" />
                                  <div className="h-3 w-1/2 animate-pulse rounded bg-muted" />
                                </div>
                              </div>
                            ))}
                          </div>
                        ) : mappedRecentUpdates.length === 0 ? (
                          <p className="px-4 py-8 text-center text-[13px] text-muted-foreground">
                            No recent issue updates yet.
                          </p>
                        ) : (
                          <ul className="divide-y divide-border">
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
                                  className="group flex items-start gap-3 px-4 py-3 transition-colors hover:bg-[var(--surface-hover)]"
                                >
                                  <CategoryIconBadge category={update.category} size="sm" />
                                  <div className="min-w-0 flex-1">
                                    <div className="flex items-start justify-between gap-2">
                                      <p className="text-[13px] font-semibold leading-snug text-foreground transition-colors group-hover:text-[var(--accent-signal-foreground)]">
                                        {update.title}
                                      </p>
                                      <span className="shrink-0 font-mono text-[12px] tabular-nums text-muted-foreground">
                                        {formatRelativeTime(update.updatedAt)}
                                      </span>
                                    </div>
                                    <div className="mt-1.5 flex flex-wrap items-center gap-2">
                                      <StatusBadge status={update.status} className="px-1.5 py-0.5 text-[12px]" />
                                      <span className="text-[12px] text-muted-foreground">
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
              ),
            },
            {
              id: "my-buildings",
              label: "My buildings",
              content: <MyBuildingsWatchCard />,
            },
            {
              id: "impact",
              label: "Impact & verified",
              content: (
                <div className="space-y-5">
                  <VerifiedImpactFeed
                    items={recentlyFixed}
                    awaitingVerification={awaitingVerification}
                    isLoading={isLoading}
                  />
                  <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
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
                      emptyAction={
                        <ButtonLink href="/student/issues?status=ACTIVE" variant="outline" size="sm">
                          Browse Active Issues
                        </ButtonLink>
                      }
                      headerAction={
                        <Link
                          href="/student/issues?status=ACTIVE"
                          className="text-[12px] font-medium text-[var(--accent-signal-foreground)] hover:underline"
                        >
                          All active
                        </Link>
                      }
                    />
                  </div>
                </div>
              ),
            },
            ...(pendingCount > 0
              ? [
                  {
                    id: "verification",
                    label: "Needs verification",
                    badge: pendingCount,
                    content: <NeedsVerificationBanner items={awaitingVerification} />,
                  },
                ]
              : []),
          ]}
        />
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
