import { Inbox, CheckCircle2, Clock, AlertTriangle, Star, ShieldCheck } from 'lucide-react';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
import type { AnalyticsData } from '../../types';

function formatResolutionTime(ms: number) {
  if (ms <= 0) return 'N/A';
  const hours = ms / (1000 * 60 * 60);
  if (hours < 24) {
    return `${hours.toFixed(1)} hrs`;
  }
  const days = hours / 24;
  return `${days.toFixed(1)} days`;
}

type PerformanceMetricsProps = {
  data: AnalyticsData;
  scope?: 'department' | 'personal';
};

export function PerformanceMetrics({ data, scope }: PerformanceMetricsProps) {
  const effectiveScope = scope ?? data.scope ?? 'department';
  const isPersonal = effectiveScope === 'personal';
  const overduePercent = data.openIssues ? Math.round((data.overdueIssues / data.openIssues) * 100) : 0;
  const ftf = data.firstTimeFix;

  return (
    <section className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
      {/* Card: Open Issues */}
      <Card className="hover:shadow-card-hover hover:border-amber-500/30 transition-all duration-300 relative overflow-hidden bg-card">
        <div className="absolute top-0 left-0 w-full h-[3px] bg-amber-500" />
        <CardHeader className="flex flex-row items-center justify-between pb-2 space-y-0">
          <span className="text-[12px] font-bold text-muted-foreground uppercase tracking-wider">
            {isPersonal ? 'My Open Issues' : 'Open Issues'}
          </span>
          <Inbox className="h-4 w-4 text-amber-600 dark:text-amber-400" />
        </CardHeader>
        <CardContent>
          <div className="text-3xl font-black text-foreground">{data.openIssues}</div>
          <p className="text-[11px] text-muted-foreground mt-1">
            {isPersonal ? 'Assigned or assisting tasks' : 'Department pending & active queue'}
          </p>
        </CardContent>
      </Card>

      {/* Card: Resolved Issues */}
      <Card className="hover:shadow-card-hover hover:border-emerald-500/30 transition-all duration-300 relative overflow-hidden bg-card">
        <div className="absolute top-0 left-0 w-full h-[3px] bg-emerald-500" />
        <CardHeader className="flex flex-row items-center justify-between pb-2 space-y-0">
          <span className="text-[12px] font-bold text-muted-foreground uppercase tracking-wider">
            {isPersonal ? 'My Resolved' : 'Resolved'}
          </span>
          <CheckCircle2 className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
        </CardHeader>
        <CardContent>
          <div className="text-3xl font-black text-foreground">{data.resolvedIssues}</div>
          <p className="text-[11px] text-muted-foreground mt-1">
            {isPersonal ? 'Tasks you led or assisted resolving' : 'Department issues resolved'}
          </p>
        </CardContent>
      </Card>

      {/* Card: Average Resolution Time */}
      <Card className="hover:shadow-card-hover hover:border-[var(--teal)]/40 transition-all duration-300 relative overflow-hidden bg-card">
        <div className="absolute top-0 left-0 w-full h-[3px] bg-[var(--teal)]" />
        <CardHeader className="flex flex-row items-center justify-between pb-2 space-y-0">
          <span className="text-[12px] font-bold text-muted-foreground uppercase tracking-wider">Resolution Time</span>
          <Clock className="h-4 w-4 text-primary dark:text-[#7FE0C7]" />
        </CardHeader>
        <CardContent>
          <div className="text-3xl font-black text-foreground">
            {formatResolutionTime(data.averageResolutionTimeMs)}
          </div>
          <p className="text-[11px] text-muted-foreground mt-1">Average duration from creation</p>
        </CardContent>
      </Card>

      {/* Card: Overdue Issues */}
      <Card className="hover:shadow-card-hover hover:border-rose-500/30 transition-all duration-300 relative overflow-hidden bg-card">
        <div className="absolute top-0 left-0 w-full h-[3px] bg-rose-500" />
        <CardHeader className="flex flex-row items-center justify-between pb-2 space-y-0">
          <span className="text-[12px] font-bold text-muted-foreground uppercase tracking-wider">Overdue</span>
          <AlertTriangle className="h-4 w-4 text-rose-600 dark:text-rose-400" />
        </CardHeader>
        <CardContent>
          <div className="text-3xl font-black text-foreground">{data.overdueIssues}</div>
          <p className="text-[11px] text-muted-foreground mt-1">
            {overduePercent}% of {isPersonal ? 'your open tasks' : 'open queue'} overdue
          </p>
        </CardContent>
      </Card>

      {/* Card: Student Satisfaction */}
      <Card className="hover:shadow-card-hover hover:border-primary/35 transition-all duration-300 relative overflow-hidden bg-card">
        <div className="absolute top-0 left-0 w-full h-[3px] bg-primary" />
        <CardHeader className="flex flex-row items-center justify-between pb-2 space-y-0">
          <span className="text-[12px] font-bold text-muted-foreground uppercase tracking-wider">Satisfaction</span>
          <Star className="h-4 w-4 text-primary" />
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

      {/* Card: First-Time-Fix Rate */}
      <Card className="hover:shadow-card-hover hover:border-[var(--surface-mint-border)] transition-all duration-300 relative overflow-hidden bg-card">
        <div className="absolute top-0 left-0 w-full h-[3px] bg-[#0F3D36] dark:bg-[#7FE0C7]" />
        <CardHeader className="flex flex-row items-center justify-between pb-2 space-y-0">
          <span className="text-[12px] font-bold text-muted-foreground uppercase tracking-wider">First-Time Fix</span>
          <ShieldCheck className="h-4 w-4 text-[#0F3D36] dark:text-[#7FE0C7]" />
        </CardHeader>
        <CardContent>
          <div className="text-3xl font-black text-foreground">
            {ftf && ftf.firstTimeFixRate !== null ? `${ftf.firstTimeFixRate}%` : 'N/A'}
          </div>
          <p className="text-[11px] text-muted-foreground mt-1">
            {ftf && ftf.evaluatedCount > 0
              ? `${ftf.verifiedFirstTryCount}/${ftf.evaluatedCount} verified 1st try · ${ftf.disputedIssuesCount} disputed`
              : 'No verified completions yet'}
          </p>
        </CardContent>
      </Card>
    </section>
  );
}
