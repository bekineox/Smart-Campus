'use client';

import Link from 'next/link';
import { useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  ClipboardList,
  Star,
  UserMinus,
  Users,
} from 'lucide-react';
import { fetchWithAuth } from '@/lib/api';
import Topbar from '@/components/layout/topbar';
import { PageContainer } from '@/components/layout/page-container';
import {
  PageHeader,
  PageHeaderActions,
  PageHeaderDescription,
  PageHeaderHeading,
} from '@/components/layout/page-header';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { EmptyState } from '@/components/ui/feedback/empty-state';
import { TableSkeleton } from '@/components/ui/feedback/loading-state';
import { OverviewMetricCard } from '@/features/dashboard/components/OverviewMetricCard';
import type { DashboardMetric } from '@/features/dashboard/components/types';
import { getSlaInfo } from '@/features/issues/utils/sla';
import type { QueueIssueItem, StaffOption } from '@/features/issues/components/department-queue-view';

interface ScoreboardMember {
  id: string;
  name: string | null;
  resolvedCount: number;
  averageRating: number | null;
  ratingsCount: number;
}

export default function DepartmentTeamPage() {
  const { data: userProfile, isLoading: profileLoading } = useQuery<{
    id: string;
    isManager?: boolean;
    department?: { name?: string } | null;
  }>({
    queryKey: ['user-profile'],
    queryFn: async () => {
      const response = await fetchWithAuth('/api/auth/profile');
      if (!response.ok) throw new Error('Failed to fetch profile');
      return response.json();
    },
  });

  const isManager = Boolean(userProfile?.isManager);

  const { data: staffMembers = [], isLoading: staffLoading } = useQuery<
    Array<StaffOption & { email: string }>
  >({
    queryKey: ['department-staff-members'],
    queryFn: async () => {
      const response = await fetchWithAuth('/api/users/department-staff');
      if (!response.ok) throw new Error('Failed to load team roster');
      return response.json();
    },
    enabled: isManager,
  });

  const { data: issues = [], isLoading: issuesLoading } = useQuery<QueueIssueItem[]>({
    queryKey: ['department-all-issues'],
    queryFn: async () => {
      const response = await fetchWithAuth('/api/issues');
      if (!response.ok) throw new Error('Failed to fetch department issues');
      const { data } = await response.json();
      return data;
    },
    enabled: isManager,
  });

  const { data: dashboardData } = useQuery<{
    analytics?: {
      scoreboard?: ScoreboardMember[];
      averageRating?: number | null;
      ratingsCount?: number;
    };
  }>({
    queryKey: ['department-dashboard'],
    queryFn: async () => {
      const response = await fetchWithAuth('/api/dashboard/department');
      if (!response.ok) throw new Error('Failed to fetch analytics');
      return response.json();
    },
    enabled: isManager,
  });

  const activeIssues = useMemo(
    () => issues.filter((i) => i.status !== 'RESOLVED' && i.status !== 'REJECTED'),
    [issues]
  );

  const unassignedCount = useMemo(
    () => activeIssues.filter((i) => !(i.assignedStaffId || i.assignedStaff?.id)).length,
    [activeIssues]
  );

  const teamRows = useMemo(() => {
    const scoreboardMap = new Map<string, ScoreboardMember>();
    for (const member of dashboardData?.analytics?.scoreboard ?? []) {
      scoreboardMap.set(member.id, member);
    }

    return staffMembers.map((member) => {
      const memberActive = activeIssues.filter(
        (i) => (i.assignedStaffId || i.assignedStaff?.id) === member.id
      );
      const inProgressCount = memberActive.filter((i) => i.status === 'IN_PROGRESS').length;
      const urgentCount = memberActive.filter((i) => {
        const sla = getSlaInfo({
          status: i.status,
          priority: i.priority,
          createdAt: i.createdAt,
          updatedAt: i.updatedAt,
        });
        return sla.state === 'overdue' || i.priority === 'CRITICAL' || i.priority === 'HIGH';
      }).length;

      const score = scoreboardMap.get(member.id);
      return {
        ...member,
        activeCount: memberActive.length,
        inProgressCount,
        urgentCount,
        resolvedCount: score?.resolvedCount ?? 0,
        averageRating: score?.averageRating ?? null,
        ratingsCount: score?.ratingsCount ?? 0,
      };
    });
  }, [staffMembers, activeIssues, dashboardData]);

  const isLoading = profileLoading || (isManager && (staffLoading || issuesLoading));

  const ratingsCount = dashboardData?.analytics?.ratingsCount ?? 0;
  const avgRating = dashboardData?.analytics?.averageRating;

  const metrics: DashboardMetric[] = [
    {
      label: 'Department Technicians',
      value: staffMembers.length,
      icon: Users,
      color: 'text-primary',
      bg: 'bg-primary/10',
      subtitle: userProfile?.department?.name
        ? `${userProfile.department.name} roster`
        : 'Active department staff',
    },
    {
      label: 'Active Department Queue',
      value: activeIssues.length,
      icon: ClipboardList,
      color: 'text-amber-600',
      bg: 'bg-amber-500/10',
      subtitle: 'Open, assigned, or in verification',
      href: '/department/issues',
    },
    {
      label: 'Unassigned Tickets',
      value: unassignedCount,
      icon: UserMinus,
      color: unassignedCount > 0 ? 'text-rose-600' : 'text-emerald-600',
      bg: unassignedCount > 0 ? 'bg-rose-500/10' : 'bg-emerald-500/10',
      subtitle: unassignedCount > 0 ? 'Need technician dispatch' : 'All tickets assigned',
      href: '/department/issues?tab=unassigned',
    },
    {
      label: 'Team Student Rating',
      value: ratingsCount > 0 && avgRating != null ? `${Number(avgRating).toFixed(1)}/5` : '—',
      icon: Star,
      color: 'text-emerald-600',
      bg: 'bg-emerald-500/10',
      subtitle: ratingsCount > 0 ? `From ${ratingsCount} verified fixes` : 'No student ratings yet',
    },
  ];

  return (
    <div className="min-h-screen bg-background">
      <Topbar title="Team & Workload" subtitle="Monitor technician capacity and dispatch work" />
      <PageContainer>
        <PageHeader>
          <div>
            <PageHeaderHeading>Team &amp; Workload</PageHeaderHeading>
            <PageHeaderDescription>
              Balance active issue loads across technicians and dispatch unassigned campus tickets.
            </PageHeaderDescription>
          </div>
          <PageHeaderActions>
            <Link href="/department/issues?tab=unassigned">
              <Button variant="outline" size="sm" className="h-9 gap-1.5">
                Dispatch Unassigned ({unassignedCount})
                <ArrowRight className="h-3.5 w-3.5" />
              </Button>
            </Link>
          </PageHeaderActions>
        </PageHeader>

        {!profileLoading && !isManager ? (
          <EmptyState
            icon={AlertCircle}
            title="Manager access required"
            description="Team workload management is available to department managers. View your personal tasks in the Work Queue."
            action={
              <Link href="/department/issues">
                <Button size="sm">Go to Work Queue</Button>
              </Link>
            }
          />
        ) : (
          <>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {metrics.map((metric) => (
                <OverviewMetricCard key={metric.label} metric={metric} isLoading={isLoading} />
              ))}
            </div>

            {isLoading ? (
              <TableSkeleton rows={4} columns={6} />
            ) : teamRows.length === 0 ? (
              <EmptyState
                icon={Users}
                title="No technicians assigned to this department"
                description="Ask a campus administrator to assign staff accounts to your department."
              />
            ) : (
              <Card className="py-0 overflow-hidden shadow-xs">
                <div className="flex items-center justify-between border-b border-border px-5 py-3.5">
                  <div>
                    <h2 className="text-[14px] font-semibold text-foreground">
                      Technician Workload Breakdown
                    </h2>
                    <p className="text-[12px] text-muted-foreground">
                      Live active backlog, urgent load, and historical resolution metrics per staff member.
                    </p>
                  </div>
                </div>
                <CardContent className="p-0">
                  <div className="overflow-x-auto">
                    <table className="w-full border-collapse text-left">
                      <thead>
                        <tr className="border-b border-border bg-secondary/35 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                          <th className="py-2.5 pl-5 pr-3">Technician</th>
                          <th className="px-3 py-2.5 whitespace-nowrap">Active</th>
                          <th className="px-3 py-2.5 whitespace-nowrap">In Progress</th>
                          <th className="px-3 py-2.5 whitespace-nowrap">Overdue / High</th>
                          <th className="px-3 py-2.5 whitespace-nowrap">Resolved</th>
                          <th className="px-3 py-2.5 whitespace-nowrap">Rating</th>
                          <th className="py-2.5 pl-3 pr-5 text-right whitespace-nowrap">Queue</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-border/60 text-[13px]">
                        {teamRows.map((member) => (
                          <tr key={member.id} className="hover:bg-secondary/25 transition-colors">
                            <td className="py-3.5 pl-5 pr-3">
                              <div className="flex items-center gap-3">
                                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-primary/10 text-[12px] font-semibold text-primary">
                                  {member.name.charAt(0).toUpperCase()}
                                </div>
                                <div className="min-w-0">
                                  <p className="font-medium text-foreground truncate">{member.name}</p>
                                  <p className="text-[11.5px] text-muted-foreground truncate">
                                    {member.email}
                                  </p>
                                </div>
                              </div>
                            </td>
                            <td className="px-3 py-3.5 font-semibold tabular-nums text-foreground">
                              {member.activeCount}
                            </td>
                            <td className="px-3 py-3.5 tabular-nums text-muted-foreground">
                              {member.inProgressCount}
                            </td>
                            <td className="px-3 py-3.5 tabular-nums">
                              {member.urgentCount > 0 ? (
                                <span className="inline-flex items-center rounded-md border border-rose-500/25 bg-rose-500/10 px-2 py-0.5 text-[11px] font-semibold text-rose-700">
                                  {member.urgentCount} urgent
                                </span>
                              ) : (
                                <span className="text-[12px] text-muted-foreground">0</span>
                              )}
                            </td>
                            <td className="px-3 py-3.5 tabular-nums">
                              <span className="inline-flex items-center gap-1 font-medium text-emerald-700">
                                <CheckCircle2 className="h-3.5 w-3.5" />
                                {member.resolvedCount}
                              </span>
                            </td>
                            <td className="px-3 py-3.5 tabular-nums text-[12.5px] text-muted-foreground">
                              {member.averageRating != null ? `${member.averageRating}/5` : '—'}
                            </td>
                            <td className="py-3.5 pl-3 pr-5 text-right whitespace-nowrap">
                              <Link
                                href={`/department/issues?staffId=${member.id}`}
                                className="inline-flex items-center gap-1 rounded-md border border-border bg-background px-2.5 py-1 text-[12px] font-medium text-foreground shadow-xs transition-colors hover:border-primary/40 hover:bg-primary/5 hover:text-primary"
                              >
                                View tasks
                                <ArrowRight className="h-3 w-3" />
                              </Link>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </CardContent>
              </Card>
            )}
          </>
        )}
      </PageContainer>
    </div>
  );
}
