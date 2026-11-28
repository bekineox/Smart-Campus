'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import {
  AlertTriangle,
  ArrowUpDown,
  Award,
  Building2,
  Clock,
  Download,
  Star,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { downloadCsv, getCsvDateStamp, type CsvCell } from '@/lib/csv';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { EmptyState } from '@/components/ui/feedback/empty-state';
import {
  ANALYTICS_RANGE_OPTIONS,
  formatResolutionDurationHours,
  type AnalyticsRange,
  type DepartmentScorecardRow,
} from '@/features/dashboard/utils/department-scorecard';

type SortField =
  | 'departmentName'
  | 'totalIssues'
  | 'slaComplianceRate'
  | 'avgResolutionHours'
  | 'currentlyOverdueCount'
  | 'avgRating'
  | 'resolvedIssues';

interface DepartmentSlaScorecardProps {
  rows: DepartmentScorecardRow[];
  range: AnalyticsRange;
}

function getComplianceTone(rate: number | null) {
  if (rate === null) {
    return {
      bar: 'bg-muted-foreground/30',
      text: 'text-muted-foreground',
      badge: 'border-border bg-secondary/60 text-muted-foreground',
    };
  }
  if (rate >= 85) {
    return {
      bar: 'bg-emerald-500',
      text: 'text-emerald-700 dark:text-emerald-400',
      badge: 'border-emerald-500/25 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400',
    };
  }
  if (rate >= 65) {
    return {
      bar: 'bg-amber-500',
      text: 'text-amber-700 dark:text-amber-400',
      badge: 'border-amber-500/25 bg-amber-500/10 text-amber-700 dark:text-amber-400',
    };
  }
  return {
    bar: 'bg-rose-500',
    text: 'text-rose-700 dark:text-rose-400',
    badge: 'border-rose-500/25 bg-rose-500/10 text-rose-700 dark:text-rose-400',
  };
}

export function DepartmentSlaScorecard({ rows, range }: DepartmentSlaScorecardProps) {
  const [sortField, setSortField] = useState<SortField>('slaComplianceRate');
  const [sortDirection, setSortDirection] = useState<'asc' | 'desc'>('desc');

  const rangeLabel =
    ANALYTICS_RANGE_OPTIONS.find((opt) => opt.value === range)?.label ?? 'All time';

  const summary = useMemo(() => {
    const operationalRows = rows.filter((r) => r.isOperational);
    let totalMet = 0;
    let totalBreached = 0;
    let totalOverdue = 0;
    let weightedHoursSum = 0;
    let totalResolved = 0;
    let weightedRatingSum = 0;
    let totalRated = 0;

    for (const row of operationalRows) {
      totalMet += row.slaMetCount;
      totalBreached += row.slaBreachedCount;
      totalOverdue += row.currentlyOverdueCount;
      if (row.avgResolutionHours !== null && row.resolvedIssues > 0) {
        weightedHoursSum += row.avgResolutionHours * row.resolvedIssues;
        totalResolved += row.resolvedIssues;
      }
      if (row.avgRating !== null && row.ratedCount > 0) {
        weightedRatingSum += row.avgRating * row.ratedCount;
        totalRated += row.ratedCount;
      }
    }

    const totalEvaluated = totalMet + totalBreached;
    return {
      departmentCount: operationalRows.length,
      overallCompliance:
        totalEvaluated > 0 ? Math.round((totalMet / totalEvaluated) * 100) : null,
      overallAvgHours:
        totalResolved > 0 ? Number((weightedHoursSum / totalResolved).toFixed(1)) : null,
      totalOverdue,
      overallRating:
        totalRated > 0 ? Number((weightedRatingSum / totalRated).toFixed(2)) : null,
    };
  }, [rows]);

  const sortedRows = useMemo(() => {
    const copy = [...rows];
    copy.sort((a, b) => {
      // Keep non-operational / unassigned row at bottom unless explicitly sorting by name/total
      if (sortField !== 'departmentName' && sortField !== 'totalIssues') {
        if (a.isOperational !== b.isOperational) {
          return a.isOperational ? -1 : 1;
        }
      }

      const dir = sortDirection === 'asc' ? 1 : -1;
      if (sortField === 'departmentName') {
        return a.departmentName.localeCompare(b.departmentName) * dir;
      }

      const valA = a[sortField];
      const valB = b[sortField];

      if (valA === null && valB === null) return 0;
      if (valA === null) return 1;
      if (valB === null) return -1;
      return (valA - valB) * dir;
    });
    return copy;
  }, [rows, sortField, sortDirection]);

  const handleSort = (field: SortField) => {
    if (sortField === field) {
      setSortDirection((prev) => (prev === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortField(field);
      setSortDirection(field === 'departmentName' || field === 'avgResolutionHours' ? 'asc' : 'desc');
    }
  };

  const handleExportScorecardCsv = () => {
    if (sortedRows.length === 0) return;

    const csvRows: CsvCell[][] = sortedRows.map((row) => [
      row.departmentName,
      row.isOperational ? 'Operational' : 'Unassigned / Other',
      row.totalIssues,
      row.activeIssues,
      row.resolvedIssues,
      `${row.resolutionRate}%`,
      row.slaComplianceRate !== null ? `${row.slaComplianceRate}%` : 'N/A',
      row.slaMetCount,
      row.slaBreachedCount,
      row.currentlyOverdueCount,
      row.avgResolutionHours !== null ? row.avgResolutionHours : 'N/A',
      row.avgRating !== null ? row.avgRating : 'N/A',
      row.ratedCount,
    ]);

    downloadCsv(
      `department-sla-scorecard-${range}-${getCsvDateStamp()}.csv`,
      [
        'Department',
        'Type',
        'Total Issues',
        'Active Queue',
        'Resolved Issues',
        'Resolution Rate',
        'SLA Compliance Rate',
        'SLA Met Count',
        'SLA Breached Count',
        'Currently Overdue',
        'Avg Resolution Hours',
        'Avg Student Rating (1-5)',
        'Rated Count',
      ],
      csvRows
    );
  };

  return (
    <Card className="overflow-hidden">
      <CardHeader className="border-b border-border bg-[var(--surface-mint)]/25 pb-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="flex items-center gap-2">
              <Award className="h-4 w-4 text-primary" />
              <CardTitle className="text-base font-semibold">
                Department SLA &amp; Accountability Scorecard
              </CardTitle>
              <Badge variant="outline" className="text-[11px]">
                {rangeLabel}
              </Badge>
            </div>
            <CardDescription className="mt-1">
              Tracks per-department SLA compliance, resolution speed, active overdue backlog, and student verification ratings.
            </CardDescription>
          </div>

          <Button
            type="button"
            variant="outline"
            size="sm"
            className="h-8 shrink-0 gap-1.5"
            disabled={sortedRows.length === 0}
            onClick={handleExportScorecardCsv}
          >
            <Download className="h-3.5 w-3.5" />
            Export Scorecard CSV
          </Button>
        </div>

        {/* Scorecard Mini-KPI Strip */}
        <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
          <div className="rounded-lg border border-border bg-card px-3 py-2">
            <p className="text-[11px] font-medium text-muted-foreground">Operational Teams</p>
            <p className="mt-0.5 text-lg font-bold tabular-nums">{summary.departmentCount}</p>
          </div>
          <div className="rounded-lg border border-[var(--surface-mint-border)]/50 bg-[var(--surface-mint)]/45 px-3 py-2">
            <p className="text-[11px] font-medium text-muted-foreground">Campus SLA Compliance</p>
            <p
              className={cn(
                'mt-0.5 text-lg font-bold tabular-nums',
                getComplianceTone(summary.overallCompliance).text
              )}
            >
              {summary.overallCompliance !== null ? `${summary.overallCompliance}%` : '—'}
            </p>
          </div>
          <div className="rounded-lg border border-border bg-card px-3 py-2">
            <p className="text-[11px] font-medium text-muted-foreground">Avg Resolution Time</p>
            <p className="mt-0.5 text-lg font-bold tabular-nums">
              {formatResolutionDurationHours(summary.overallAvgHours)}
            </p>
          </div>
          <div className="rounded-lg border border-border bg-card px-3 py-2">
            <p className="text-[11px] font-medium text-muted-foreground">Avg Verification Rating</p>
            <p className="mt-0.5 flex items-center gap-1 text-lg font-bold tabular-nums">
              {summary.overallRating !== null ? (
                <>
                  <span>{summary.overallRating.toFixed(1)}</span>
                  <Star className="h-4 w-4 fill-amber-400 text-amber-500" />
                </>
              ) : (
                <span className="text-muted-foreground">—</span>
              )}
            </p>
          </div>
        </div>
      </CardHeader>

      <CardContent className="p-0">
        {sortedRows.length === 0 ? (
          <div className="p-6">
            <EmptyState
              icon={Building2}
              title="No department scorecard data"
              description="No departments or reported issues were found for this date window."
            />
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-border bg-[var(--surface-mint)]/45 text-[11px] font-semibold uppercase tracking-wider text-secondary-foreground">
                  <th className="py-2.5 pl-4 pr-3">
                    <button
                      type="button"
                      onClick={() => handleSort('departmentName')}
                      className="inline-flex items-center gap-1 hover:text-foreground"
                    >
                      Department
                      <ArrowUpDown className="h-3 w-3" />
                    </button>
                  </th>
                  <th className="px-3 py-2.5 whitespace-nowrap">
                    <button
                      type="button"
                      onClick={() => handleSort('totalIssues')}
                      className="inline-flex items-center gap-1 hover:text-foreground"
                    >
                      Volume
                      <ArrowUpDown className="h-3 w-3" />
                    </button>
                  </th>
                  <th className="px-3 py-2.5 whitespace-nowrap min-w-[170px]">
                    <button
                      type="button"
                      onClick={() => handleSort('slaComplianceRate')}
                      className="inline-flex items-center gap-1 hover:text-foreground"
                    >
                      SLA Compliance
                      <ArrowUpDown className="h-3 w-3" />
                    </button>
                  </th>
                  <th className="px-3 py-2.5 whitespace-nowrap">
                    <button
                      type="button"
                      onClick={() => handleSort('avgResolutionHours')}
                      className="inline-flex items-center gap-1 hover:text-foreground"
                    >
                      Avg Resolution
                      <ArrowUpDown className="h-3 w-3" />
                    </button>
                  </th>
                  <th className="px-3 py-2.5 whitespace-nowrap">
                    <button
                      type="button"
                      onClick={() => handleSort('currentlyOverdueCount')}
                      className="inline-flex items-center gap-1 hover:text-foreground"
                    >
                      Overdue
                      <ArrowUpDown className="h-3 w-3" />
                    </button>
                  </th>
                  <th className="px-3 py-2.5 whitespace-nowrap">
                    <button
                      type="button"
                      onClick={() => handleSort('avgRating')}
                      className="inline-flex items-center gap-1 hover:text-foreground"
                    >
                      Student Rating
                      <ArrowUpDown className="h-3 w-3" />
                    </button>
                  </th>
                  <th className="py-2.5 pl-3 pr-4 text-right whitespace-nowrap">
                    <button
                      type="button"
                      onClick={() => handleSort('resolvedIssues')}
                      className="inline-flex items-center gap-1 hover:text-foreground"
                    >
                      Resolved
                      <ArrowUpDown className="h-3 w-3" />
                    </button>
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/60 text-[13px]">
                {sortedRows.map((row) => {
                  const tone = getComplianceTone(row.slaComplianceRate);
                  const rowKey = row.departmentId ?? '__unassigned__';
                  const detailHref = row.departmentId
                    ? `/admin/departments/${row.departmentId}`
                    : '/admin/assignments?tab=unassigned';

                  return (
                    <tr
                      key={rowKey}
                      className={cn(
                        'transition-colors hover:bg-[var(--surface-mint)]/25',
                        !row.isOperational && 'bg-amber-500/[0.03]'
                      )}
                    >
                      <td className="py-3 pl-4 pr-3 align-middle">
                        <div className="flex items-center gap-2">
                          <Link
                            href={detailHref}
                            className="font-medium text-foreground hover:text-primary hover:underline"
                          >
                            {row.departmentName}
                          </Link>
                          {!row.isOperational && (
                            <Badge variant="outline" className="text-[10px] border-amber-500/30 text-amber-700 dark:text-amber-300">
                              Needs Routing
                            </Badge>
                          )}
                        </div>
                      </td>

                      <td className="px-3 py-3 align-middle whitespace-nowrap tabular-nums">
                        <span className="font-semibold text-foreground">{row.totalIssues}</span>
                        <span className="ml-1.5 text-xs text-muted-foreground">
                          ({row.activeIssues} active)
                        </span>
                      </td>

                      <td className="px-3 py-3 align-middle">
                        {row.slaComplianceRate !== null ? (
                          <div className="space-y-1">
                            <div className="flex items-center justify-between gap-2 text-xs">
                              <span className={cn('font-semibold tabular-nums', tone.text)}>
                                {row.slaComplianceRate}%
                              </span>
                              <span className="text-[11px] text-muted-foreground tabular-nums">
                                {row.slaMetCount}/{row.slaMetCount + row.slaBreachedCount} on time
                              </span>
                            </div>
                            <div className="h-1.5 w-full overflow-hidden rounded-full bg-secondary">
                              <div
                                className={cn('h-full rounded-full transition-all', tone.bar)}
                                style={{ width: `${row.slaComplianceRate}%` }}
                              />
                            </div>
                          </div>
                        ) : (
                          <span className="text-xs text-muted-foreground">No SLA closed/overdue yet</span>
                        )}
                      </td>

                      <td className="px-3 py-3 align-middle whitespace-nowrap tabular-nums">
                        <span className="inline-flex items-center gap-1 text-foreground">
                          <Clock className="h-3.5 w-3.5 text-muted-foreground" />
                          {formatResolutionDurationHours(row.avgResolutionHours)}
                        </span>
                      </td>

                      <td className="px-3 py-3 align-middle whitespace-nowrap">
                        {row.currentlyOverdueCount > 0 ? (
                          <Link
                            href="/admin/issues?tab=breached"
                            className="inline-flex items-center gap-1 rounded-full border border-rose-500/30 bg-rose-500/10 px-2 py-0.5 text-xs font-semibold text-rose-700 hover:bg-rose-500/20 dark:text-rose-300"
                          >
                            <AlertTriangle className="h-3 w-3" />
                            {row.currentlyOverdueCount} overdue
                          </Link>
                        ) : (
                          <span className="text-xs font-medium text-primary dark:text-[#7FE0C7]">
                            0 overdue
                          </span>
                        )}
                      </td>

                      <td className="px-3 py-3 align-middle whitespace-nowrap">
                        {row.avgRating !== null ? (
                          <span className="inline-flex items-center gap-1 font-medium tabular-nums">
                            <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-500" />
                            <span>{row.avgRating.toFixed(1)}</span>
                            <span className="text-xs text-muted-foreground">({row.ratedCount})</span>
                          </span>
                        ) : (
                          <span className="text-xs text-muted-foreground">No ratings</span>
                        )}
                      </td>

                      <td className="py-3 pl-3 pr-4 align-middle text-right whitespace-nowrap tabular-nums">
                        <span className="font-semibold text-foreground">{row.resolvedIssues}</span>
                        <span className="ml-1 text-xs text-muted-foreground">
                          ({row.resolutionRate}%)
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
