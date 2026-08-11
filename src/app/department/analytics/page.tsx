'use client';

import { fetchWithAuth } from '@/lib/api';
import { useQuery } from '@tanstack/react-query';
import { useRouter } from 'next/navigation';
import { useEffect } from 'react';
import { useAuthToken } from '@/lib/use-auth-token';
import {
  Clock,
  CheckCircle2,
  AlertTriangle,
  Star,
  Loader2,
  TrendingUp,
  Inbox,
  ArrowRight,
} from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';

type TechnicianScore = {
  id: string;
  name: string;
  resolvedCount: number;
  averageRating: number | null;
  ratingsCount: number;
};

type AnalyticsData = {
  openIssues: number;
  resolvedIssues: number;
  averageResolutionTimeMs: number;
  overdueIssues: number;
  studentSatisfaction: number;
  averageRating: number;
  ratingsCount: number;
  scoreboard: TechnicianScore[] | null;
};

function formatResolutionTime(ms: number) {
  if (ms <= 0) return 'N/A';
  const hours = ms / (1000 * 60 * 60);
  if (hours < 24) {
    return `${hours.toFixed(1)} hrs`;
  }
  const days = hours / 24;
  return `${days.toFixed(1)} days`;
}

export default function DepartmentAnalyticsPage() {
  const router = useRouter();
  const token = useAuthToken();

  useEffect(() => {
    if (token === null) {
      router.push('/login');
    }
  }, [router, token]);

  const { data: userProfile } = useQuery({
    queryKey: ['user-profile', token],
    queryFn: async () => {
      const response = await fetchWithAuth('/api/auth/profile', {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!response.ok) throw new Error('Failed to fetch profile');
      const json = await response.json();
      return json.data ?? json;
    },
    enabled: !!token,
  });

  const isManager = userProfile?.isManager ?? false;

  const { data, isLoading, error } = useQuery<AnalyticsData>({
    queryKey: ['department-analytics', token],
    queryFn: async () => {
      const response = await fetchWithAuth('/api/issues/department/analytics', {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!response.ok) {
        throw new Error('Failed to fetch analytics data');
      }
      return response.json();
    },
    enabled: !!token,
  });

  if (!token) return null;

  if (isLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background">
        <div className="flex flex-col items-center gap-3">
          <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
          <p className="text-[13px] text-muted-foreground font-semibold">Loading department analytics...</p>
        </div>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="flex min-h-screen items-center justify-center p-6 bg-background">
        <Card className="max-w-md w-full border-destructive/20 shadow-lg">
          <CardHeader className="text-center pb-2">
            <AlertTriangle className="h-10 w-10 text-destructive mx-auto mb-2" />
            <CardTitle className="text-lg text-foreground font-bold">Error Loading Analytics</CardTitle>
            <CardDescription className="text-[13px]">
              {error?.message ?? 'Could not retrieve data from the server.'}
            </CardDescription>
          </CardHeader>
          <CardContent className="flex justify-center pt-2">
            <Button onClick={() => router.push('/department/dashboard')} size="sm">
              Back to Dashboard
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  const hasIssues = data.openIssues > 0 || data.resolvedIssues > 0;
  const overduePercent = data.openIssues ? Math.round((data.overdueIssues / data.openIssues) * 100) : 0;

  return (
    <main className="min-h-screen bg-background p-8">
      <div className="mx-auto max-w-6xl space-y-8">
        <header className="flex flex-col gap-1">
          <div className="flex items-center gap-2 text-primary font-semibold text-[13px] uppercase tracking-wider">
            <TrendingUp className="h-4 w-4" />
            Performance Metrics
          </div>
          <h1 className="text-3xl font-black tracking-tight text-foreground">Department Analytics</h1>
          <p className="text-muted-foreground text-[14px]">
            Platform diagnostics, resolution efficiency, and student feedback logs.
          </p>
        </header>

        <section className="grid gap-6 sm:grid-cols-2 lg:grid-cols-5">
          {/* Card: Open Issues */}
          <Card className="hover:shadow-md hover:border-amber-500/30 transition-all duration-300 relative overflow-hidden bg-card">
            <div className="absolute top-0 left-0 w-full h-[3px] bg-amber-500" />
            <CardHeader className="flex flex-row items-center justify-between pb-2 space-y-0">
              <span className="text-[12px] font-bold text-muted-foreground uppercase tracking-wider">Open Issues</span>
              <Inbox className="h-4 w-4 text-amber-600" />
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-black text-foreground">{data.openIssues}</div>
              <p className="text-[11px] text-muted-foreground mt-1">Pending action/in progress</p>
            </CardContent>
          </Card>

          {/* Card: Resolved Issues */}
          <Card className="hover:shadow-md hover:border-emerald-500/30 transition-all duration-300 relative overflow-hidden bg-card">
            <div className="absolute top-0 left-0 w-full h-[3px] bg-emerald-500" />
            <CardHeader className="flex flex-row items-center justify-between pb-2 space-y-0">
              <span className="text-[12px] font-bold text-muted-foreground uppercase tracking-wider">Resolved</span>
              <CheckCircle2 className="h-4 w-4 text-emerald-600" />
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-black text-foreground">{data.resolvedIssues}</div>
              <p className="text-[11px] text-muted-foreground mt-1">Issues successfully resolved</p>
            </CardContent>
          </Card>

          {/* Card: Average Resolution Time */}
          <Card className="hover:shadow-md hover:border-blue-500/30 transition-all duration-300 relative overflow-hidden bg-card">
            <div className="absolute top-0 left-0 w-full h-[3px] bg-blue-500" />
            <CardHeader className="flex flex-row items-center justify-between pb-2 space-y-0">
              <span className="text-[12px] font-bold text-muted-foreground uppercase tracking-wider">Resolution Time</span>
              <Clock className="h-4 w-4 text-blue-600" />
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-black text-foreground">
                {formatResolutionTime(data.averageResolutionTimeMs)}
              </div>
              <p className="text-[11px] text-muted-foreground mt-1">Average duration from creation</p>
            </CardContent>
          </Card>

          {/* Card: Overdue Issues */}
          <Card className="hover:shadow-md hover:border-rose-500/30 transition-all duration-300 relative overflow-hidden bg-card">
            <div className="absolute top-0 left-0 w-full h-[3px] bg-rose-500" />
            <CardHeader className="flex flex-row items-center justify-between pb-2 space-y-0">
              <span className="text-[12px] font-bold text-muted-foreground uppercase tracking-wider">Overdue</span>
              <AlertTriangle className="h-4 w-4 text-rose-600" />
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-black text-foreground">{data.overdueIssues}</div>
              <p className="text-[11px] text-muted-foreground mt-1">{overduePercent}% of open queue overdue</p>
            </CardContent>
          </Card>

          {/* Card: Student Satisfaction */}
          <Card className="hover:shadow-md hover:border-indigo-500/30 transition-all duration-300 relative overflow-hidden bg-card">
            <div className="absolute top-0 left-0 w-full h-[3px] bg-indigo-500" />
            <CardHeader className="flex flex-row items-center justify-between pb-2 space-y-0">
              <span className="text-[12px] font-bold text-muted-foreground uppercase tracking-wider">Satisfaction</span>
              <Star className="h-4 w-4 text-indigo-600" />
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-black text-foreground">
                {data.ratingsCount > 0 ? `${data.studentSatisfaction}%` : 'N/A'}
              </div>
              <p className="text-[11px] text-muted-foreground mt-1">
                {data.ratingsCount > 0 ? `${data.averageRating.toFixed(1)} / 5.0 (${data.ratingsCount} ratings)` : 'No ratings submitted'}
              </p>
            </CardContent>
          </Card>
        </section>

        {/* Detailed Insights & Actionable Advice */}
        <section className="grid gap-6 md:grid-cols-2">
          {/* Card: Operations Health Summary */}
          <Card className="shadow-sm border-border bg-card">
            <CardHeader>
              <CardTitle className="text-base font-bold text-foreground">Operational Advisory</CardTitle>
              <CardDescription className="text-[12px]">
                Calculated insights and recommendation notes based on queue metrics.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {!hasIssues ? (
                <p className="text-[13px] text-muted-foreground">
                  No issues recorded for this department yet. Metrics will start calculating once reports are assigned.
                </p>
              ) : (
                <div className="space-y-3.5">
                  {/* Insight 1: Queue Backlog */}
                  <div className="p-3 bg-secondary/30 rounded-lg space-y-1">
                    <h4 className="text-[13px] font-bold text-foreground">Queue Density Advice</h4>
                    <p className="text-[12px] text-muted-foreground leading-normal">
                      {data.openIssues > 10
                        ? 'Backlog density is high. Consider delegating pending tasks to extra staff members to prevent delays.'
                        : 'Open queue size is within normal limits. Staff workflows are operating efficiently.'}
                    </p>
                  </div>

                  {/* Insight 2: Overdue Rate */}
                  <div className="p-3 bg-secondary/30 rounded-lg space-y-1">
                    <h4 className="text-[13px] font-bold text-foreground">Overdue Task Warning</h4>
                    <p className="text-[12px] text-muted-foreground leading-normal">
                      {data.overdueIssues > 0
                        ? `There are ${data.overdueIssues} tasks currently overdue. Prioritize items stuck in progress for over 7 days.`
                        : 'No active tasks are currently marked as overdue. Excellent response discipline!'}
                    </p>
                  </div>

                  {/* Insight 3: Resolution Speed */}
                  <div className="p-3 bg-secondary/30 rounded-lg space-y-1">
                    <h4 className="text-[13px] font-bold text-foreground">Resolution Speed Index</h4>
                    <p className="text-[12px] text-muted-foreground leading-normal">
                      {data.averageResolutionTimeMs > 5 * 24 * 60 * 60 * 1000
                        ? 'Average resolution time exceeds 5 days. Inspect resource constraints or supply chain delays.'
                        : 'Resolution velocity is strong. Average turnaround time matches platform benchmarks.'}
                    </p>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Card: Student Satisfaction Index */}
          <Card className="shadow-sm border-border bg-card">
            <CardHeader>
              <CardTitle className="text-base font-bold text-foreground">Student Satisfaction Breakdown</CardTitle>
              <CardDescription className="text-[12px]">
                Student-submitted feedback reviews for verified resolutions.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-5">
              {data.ratingsCount === 0 ? (
                <div className="flex flex-col items-center justify-center py-10 text-center text-muted-foreground">
                  <Star className="h-8 w-8 text-muted-foreground/30 mb-2" />
                  <p className="text-[13px] font-semibold">No Satisfaction Ratings Yet</p>
                  <p className="text-[12px] text-muted-foreground max-w-[280px] mt-0.5">
                    Ratings appear here after students verify resolved issues.
                  </p>
                </div>
              ) : (
                <div className="space-y-4">
                  {/* satisfaction percentage bar */}
                  <div className="space-y-2">
                    <div className="flex items-center justify-between text-[13px]">
                      <span className="font-semibold text-foreground">Satisfaction Score</span>
                      <span className="font-black text-primary">{data.studentSatisfaction}%</span>
                    </div>
                    <div className="w-full bg-secondary h-2.5 rounded-full overflow-hidden">
                      <div
                        className="bg-primary h-full rounded-full transition-all duration-500"
                        style={{ width: `${data.studentSatisfaction}%` }}
                      />
                    </div>
                  </div>

                  {/* star visualization */}
                  <div className="p-4 rounded-lg bg-indigo-500/5 border border-indigo-500/10 flex items-center justify-between gap-4">
                    <div className="space-y-0.5">
                      <div className="text-2xl font-black text-foreground">{data.averageRating.toFixed(1)} / 5.0</div>
                      <p className="text-[11px] text-muted-foreground">Based on {data.ratingsCount} verified reviews</p>
                    </div>
                    <div className="flex gap-0.5 text-amber-400">
                      {[1, 2, 3, 4, 5].map((star) => (
                        <Star
                          key={star}
                          className="h-5 w-5"
                          fill={data.averageRating >= star ? 'currentColor' : 'none'}
                        />
                      ))}
                    </div>
                  </div>

                  <div className="pt-2 text-[12px] text-muted-foreground leading-relaxed">
                    Student satisfaction is compiled dynamically from student feedback upon resolution verification. Ratings reflect staff responsiveness, repair quality, and communication transparency.
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        </section>

        {isManager && data.scoreboard && data.scoreboard.length > 0 && (
          <Card className="shadow-sm border-border bg-card">
            <CardHeader>
              <CardTitle className="text-base font-bold text-foreground flex items-center gap-2">
                <span className="p-1 bg-amber-500/10 rounded-md text-amber-600">
                  <Star className="h-4 w-4" />
                </span>
                Technician Performance Scoreboard
              </CardTitle>
              <CardDescription className="text-[12px]">
                Overall rating average and resolution counts for department technicians.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-[13px]">
                  <thead>
                    <tr className="border-b border-border text-muted-foreground font-semibold">
                      <th className="pb-3 pr-4 font-bold uppercase text-[11px] tracking-wider">Technician</th>
                      <th className="pb-3 px-4 font-bold uppercase text-[11px] tracking-wider text-center">Resolved Issues</th>
                      <th className="pb-3 pl-4 font-bold uppercase text-[11px] tracking-wider text-right">Satisfaction Score</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border/60">
                    {data.scoreboard.map((tech) => (
                      <tr key={tech.id} className="hover:bg-secondary/20 transition-colors">
                        <td className="py-3.5 pr-4 font-semibold text-foreground">{tech.name}</td>
                        <td className="py-3.5 px-4 font-bold text-foreground text-center">
                          <span className="inline-flex items-center justify-center bg-emerald-500/10 text-emerald-700 px-2.5 py-0.5 rounded-full text-[12px] font-bold">
                            {tech.resolvedCount}
                          </span>
                        </td>
                        <td className="py-3.5 pl-4 text-right">
                          {tech.averageRating !== null ? (
                            <div className="inline-flex items-center gap-1.5 justify-end">
                              <span className="font-bold text-foreground">{tech.averageRating.toFixed(1)}</span>
                              <div className="flex gap-0.5 text-amber-400">
                                {[1, 2, 3, 4, 5].map((star) => (
                                  <Star
                                    key={star}
                                    className="h-3.5 w-3.5"
                                    fill={tech.averageRating! >= star ? 'currentColor' : 'none'}
                                  />
                                ))}
                              </div>
                              <span className="text-muted-foreground text-[11px] ml-1">
                                ({tech.ratingsCount} reviews)
                              </span>
                            </div>
                          ) : (
                            <span className="text-muted-foreground italic text-[12px]">No reviews yet</span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Action Button */}
        <div className="flex justify-end pt-2">
          <Button onClick={() => router.push('/department/dashboard')} className="gap-2 cursor-pointer">
            Back to Dashboard
            <ArrowRight className="h-4 w-4" />
          </Button>
        </div>
      </div>
    </main>
  );
}
