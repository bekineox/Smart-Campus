'use client';

import { useRouter } from 'next/navigation';
import Link from 'next/link';
import {
  CalendarDays,
  ShieldCheck,
  Clock3,
  BarChart3,
} from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import Topbar from '@/components/layout/topbar';
import { PageContainer } from '@/components/layout/page-container';

import { OverviewMetricProgressCard } from '@/features/dashboard/components/OverviewMetricProgressCard';
import { TrendChart } from '@/features/dashboard/components/TrendChart';
import { CalendarWidget } from '@/features/dashboard/components/CalendarWidget';
import { ImpactWidget } from '@/features/dashboard/components/ImpactWidget';
import { RecentIssues } from '@/features/dashboard/components/RecentIssues';
import { DepartmentWorkloadWidget } from '@/features/dashboard/components/DepartmentWorkloadWidget';
import { QuickAdminCommandsWidget } from '@/features/dashboard/components/QuickAdminCommandsWidget';
import { PageHeader, PageHeaderHeading, PageHeaderDescription, PageHeaderActions } from '@/components/layout/page-header';
import { useAdminDashboard } from '@/features/dashboard/hooks/use-admin-dashboard';

export default function AdminDashboardPage() {
  const router = useRouter();
  const {
    dashboard,
    isLoading,
    overviewCards,
    activityLevels,
    sortedIssues,
    impactSortBy,
    setImpactSortBy,
    visibleMonth,
    setVisibleMonth,
  } = useAdminDashboard();

  return (
    <div className="min-h-screen bg-background">
      <Topbar />
      <PageContainer className="space-y-8">
        <PageHeader variant="banner">
          <div>
            <div className="flex items-center gap-2 text-[13px] font-medium text-primary mb-1">
              <CalendarDays className="h-4 w-4" />
              Campus operations overview
            </div>
            <PageHeaderHeading>Admin Dashboard</PageHeaderHeading>
            <PageHeaderDescription>
              Live issue volume, response progress, and department workload in one place.
            </PageHeaderDescription>
          </div>

          <PageHeaderActions className="grid grid-cols-2 gap-3 sm:grid-cols-4 md:w-[560px] shrink-0">
            {[
              { label: 'Reported', value: dashboard.reported, color: 'text-info', url: '/admin/issues?status=REPORTED' },
              { label: 'In Progress', value: dashboard.inProgress + dashboard.verification, color: 'text-warning', url: '/admin/issues?status=IN_PROGRESS' },
              { label: 'Resolved', value: dashboard.resolved, color: 'text-success', url: '/admin/issues?status=RESOLVED' },
              { label: 'Rejected', value: dashboard.rejected, color: 'text-destructive', url: '/admin/issues?status=REJECTED' },
            ].map((item) => (
              <Link
                key={item.label}
                href={item.url}
                className="flex flex-col justify-center rounded-lg border border-border bg-card px-4 py-3 shadow-sm cursor-pointer hover:border-primary/30 transition-colors group"
              >
                <p className="text-[12px] font-medium text-muted-foreground group-hover:text-foreground transition-colors">{item.label}</p>
                <p className={`mt-1 text-2xl font-bold ${item.color}`}>{isLoading ? '--' : item.value}</p>
              </Link>
            ))}
          </PageHeaderActions>
        </PageHeader>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {overviewCards.map((card) => (
            <OverviewMetricProgressCard key={card.label} metric={card} isLoading={isLoading} />
          ))}
        </div>

        <div className="grid grid-cols-1 gap-6 xl:grid-cols-[minmax(0,1fr)_360px]">
          <div className="space-y-6">
            <Card>
              <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                <div>
                  <p className="text-[13px] font-semibold text-muted-foreground">Performance Overview</p>
                  <h2 className="mt-1 text-xl font-bold text-foreground">{dashboard.resolutionRate}% resolved</h2>
                  <p className="mt-1 text-[12px] text-muted-foreground">
                    {dashboard.assignmentRate}% assigned, {dashboard.engagementRate}% community engagement index
                  </p>
                </div>
                <div className="inline-flex h-9 items-center gap-2 self-start rounded-lg border border-border bg-secondary px-3 text-[12px] font-semibold text-muted-foreground">
                  <Clock3 className="h-4 w-4" />
                  Last 8 months
                </div>
              </div>
              <TrendChart data={dashboard.trend} />
            </Card>

            <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
              {[
                {
                  label: 'Active Queue',
                  value: dashboard.active,
                  detail: `${dashboard.assigned} assigned, ${dashboard.reported} waiting`,
                  icon: Clock3,
                  color: 'text-warning',
                  url: '/admin/issues?status=ACTIVE',
                },
                {
                  label: 'Community Votes',
                  value: dashboard.totalVotes,
                  detail: 'Student support signals across issues',
                  icon: BarChart3,
                  color: 'text-info',
                  url: '/admin/issues',
                },
                {
                  label: 'Verification',
                  value: dashboard.verification,
                  detail: 'Waiting for student confirmation',
                  icon: ShieldCheck,
                  color: 'text-primary',
                  url: '/admin/issues?status=VERIFICATION',
                },
              ].map((item) => {
                const Icon = item.icon;

                return (
                  <Link key={item.label} href={item.url} className="block h-full">
                    <Card
                      className="cursor-pointer hover:border-primary/30 transition-all duration-300 group flex flex-col justify-between h-full"
                    >
                      <div className="flex items-center justify-between gap-3 mb-3">
                        <p className="text-[13px] font-semibold text-muted-foreground group-hover:text-foreground transition-colors">{item.label}</p>
                        <div className="flex h-8 w-8 items-center justify-center rounded-md bg-secondary ring-1 ring-border">
                          <Icon className={`h-4 w-4 ${item.color}`} />
                        </div>
                      </div>
                      <div>
                        <p className="text-3xl font-bold text-foreground">{isLoading ? '--' : item.value}</p>
                        <p className="mt-1 text-[12px] leading-5 text-muted-foreground">{item.detail}</p>
                      </div>
                    </Card>
                  </Link>
                );
              })}
            </div>

            <RecentIssues
              title="Live Reports Feed"
              subtitle="Recent issues reported by students"
              issues={dashboard.recentReports}
              onIssueClick={(id) => router.push(`/admin/issues/${id}`)}
              showDepartment={false}
              isLoading={isLoading}
            />

            <DepartmentWorkloadWidget departmentRows={dashboard.departmentRows} isLoading={isLoading} />
          </div>

          <div className="space-y-6">
            <CalendarWidget activityLevels={activityLevels} visibleMonth={visibleMonth} onMonthChange={setVisibleMonth} />

            <QuickAdminCommandsWidget />

            <Card>
              <CardContent className="p-5">
                <p className="mb-2 text-[12px] font-semibold text-muted-foreground">Sort impact by</p>
                <Select
                  value={impactSortBy}
                  onValueChange={(value) =>
                    setImpactSortBy((value as 'impactLevel' | 'affectedStudentsCount') ?? 'affectedStudentsCount')
                  }
                >
                  <SelectTrigger className="w-full" aria-label="Sort impact by">
                    <SelectValue placeholder="Sort impact by" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="affectedStudentsCount">Affected student count</SelectItem>
                    <SelectItem value="impactLevel">Impact level</SelectItem>
                  </SelectContent>
                </Select>
              </CardContent>
            </Card>

            <ImpactWidget issues={sortedIssues} isLoading={isLoading} />
          </div>
        </div>
      </PageContainer>
    </div>
  );
}
