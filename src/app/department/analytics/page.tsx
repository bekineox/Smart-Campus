'use client';

import { useRouter } from 'next/navigation';
import { useEffect } from 'react';
import { useAuthToken } from '@/lib/use-auth-token';
import {
  AlertTriangle,
  Loader2,
  TrendingUp,
  ArrowRight,
} from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';

import { useDepartmentAnalytics } from '@/features/departments/hooks/use-department-analytics';
import { PerformanceMetrics } from '@/features/departments/components/analytics/PerformanceMetrics';
import { OperationalAdvisory } from '@/features/departments/components/analytics/OperationalAdvisory';
import { StudentSatisfactionCard } from '@/features/departments/components/analytics/StudentSatisfactionCard';
import { TechnicianScoreboard } from '@/features/departments/components/analytics/TechnicianScoreboard';

export default function DepartmentAnalyticsPage() {
  const router = useRouter();
  const token = useAuthToken();

  useEffect(() => {
    if (token === null) {
      router.push('/login');
    }
  }, [router, token]);

  const { data, isLoading, error, isManager } = useDepartmentAnalytics(token);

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

        <PerformanceMetrics data={data} />

        {/* Detailed Insights & Actionable Advice */}
        <section className="grid gap-6 md:grid-cols-2">
          <OperationalAdvisory data={data} hasIssues={hasIssues} />
          <StudentSatisfactionCard data={data} />
        </section>

        <TechnicianScoreboard data={data} isManager={isManager} />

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
