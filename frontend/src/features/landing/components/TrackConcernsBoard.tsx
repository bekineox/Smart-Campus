'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import {
  CheckCircle2,
  Clock,
  RotateCcw,
  Search,
  ThumbsUp,
  Users,
  Wrench,
} from 'lucide-react';
import {
  FALLBACK_PUBLIC_CONCERNS,
  PublicConcernSummary,
  PublicOverviewResponse,
} from '../services-data';
import { useUnionBlock } from '../useUnionContent';

const DEFAULT_TRACK_BOARD = {
  eyebrow: 'Public Transparency Ledger · /services/track-concerns',
  headline: 'Active & resolved concern feed',
};

function normalizeStatusGroup(status: string): 'open' | 'progress' | 'resolved' {
  const upper = status.toUpperCase();
  if (upper === 'RESOLVED') return 'resolved';
  if (upper === 'IN_PROGRESS' || upper === 'TRIAGED' || upper === 'ASSIGNED') return 'progress';
  return 'open';
}

function getStatusBadge(status: string) {
  const upper = status.toUpperCase();
  if (upper === 'RESOLVED') {
    return {
      label: 'Resolved',
      classes: 'bg-[#DEF7E8] text-[var(--accent-signal-foreground)]',
      icon: CheckCircle2,
      stepIndex: 3,
    };
  }
  if (upper === 'IN_PROGRESS') {
    return {
      label: 'In Progress',
      classes: 'bg-[#FFEDE3] text-[var(--accent-signal-foreground)]',
      icon: Wrench,
      stepIndex: 2,
    };
  }
  if (upper === 'TRIAGED' || upper === 'ASSIGNED') {
    return {
      label: 'Routed to Unit',
      classes: 'bg-background text-foreground border border-border',
      icon: Clock,
      stepIndex: 1,
    };
  }
  return {
    label: 'Submitted',
    classes: 'bg-background text-muted-foreground border border-border',
    icon: Clock,
    stepIndex: 0,
  };
}

const TIMELINE_STAGES = [
  'Submitted by Student',
  'Triaged & Routed',
  'Work Dispatched',
  'Verified & Resolved',
] as const;

export function TrackConcernsBoard() {
  const boardBlock = useUnionBlock('services-track', 'board', DEFAULT_TRACK_BOARD);
  const [issues, setIssues] = useState<readonly PublicConcernSummary[]>(FALLBACK_PUBLIC_CONCERNS);
  const [stats, setStats] = useState({
    openCount: 12,
    resolvedCount: 48,
    teamsCount: 6,
    avgResponseLabel: '18m',
  });
  const [isLoading, setIsLoading] = useState(true);
  const [hasLiveData, setHasLiveData] = useState(false);

  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'open' | 'progress' | 'resolved'>('all');
  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const [selectedIssueId, setSelectedIssueId] = useState<string>(FALLBACK_PUBLIC_CONCERNS[0].id);

  useEffect(() => {
    let active = true;
    fetch('/api/public/overview')
      .then((res) => (res.ok ? res.json() : null))
      .then((payload: PublicOverviewResponse | null) => {
        if (!active || !payload) return;
        setStats(payload.stats);
        if (payload.issues.length > 0) {
          setIssues(payload.issues);
          setSelectedIssueId(payload.issues[0].id);
        }
        setHasLiveData(Boolean(payload.hasLiveData));
      })
      .catch(() => {
        // Retain clean fallback concerns
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const categories = useMemo(() => {
    const unique = new Set<string>();
    issues.forEach((item) => unique.add(item.categoryLabel));
    return Array.from(unique);
  }, [issues]);

  const filteredIssues = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return issues.filter((item) => {
      const matchesQuery =
        !q ||
        item.title.toLowerCase().includes(q) ||
        item.id.toLowerCase().includes(q) ||
        item.location.toLowerCase().includes(q) ||
        item.categoryLabel.toLowerCase().includes(q);
      const matchesStatus =
        statusFilter === 'all' || normalizeStatusGroup(item.status) === statusFilter;
      const matchesCategory = categoryFilter === 'all' || item.categoryLabel === categoryFilter;
      return matchesQuery && matchesStatus && matchesCategory;
    });
  }, [issues, searchQuery, statusFilter, categoryFilter]);

  const inspectedIssue =
    filteredIssues.find((item) => item.id === selectedIssueId) ?? filteredIssues[0] ?? null;

  const resetFilters = () => {
    setSearchQuery('');
    setStatusFilter('all');
    setCategoryFilter('all');
  };

  return (
    <section
      id="concerns-tracker"
      aria-labelledby="concerns-tracker-heading"
      className="border-b border-border bg-background py-16 text-foreground md:py-24"
    >
      <div className="mx-auto max-w-7xl px-6 md:px-12">
        {/* Summary Metrics */}
        <div className="mb-10 grid grid-cols-2 gap-4 md:grid-cols-4">
          <div className="rounded-md border border-border bg-card p-5">
            <span className="text-[11px] font-semibold uppercase tracking-[0.8px] text-[var(--accent-signal-foreground)]">
              Active Cases
            </span>
            <p className="mt-1 text-[32px] font-medium tabular-nums text-foreground">
              {stats.openCount}
            </p>
          </div>
          <div className="rounded-md border border-border bg-card p-5">
            <span className="text-[11px] font-semibold uppercase tracking-[0.8px] text-[var(--accent-signal-foreground)]">
              Verified Resolved
            </span>
            <p className="mt-1 text-[32px] font-medium tabular-nums text-foreground">
              {stats.resolvedCount}
            </p>
          </div>
          <div className="rounded-md border border-border bg-card p-5">
            <span className="text-[11px] font-semibold uppercase tracking-[0.8px] text-[var(--accent-signal-foreground)]">
              Median Response
            </span>
            <p className="mt-1 text-[32px] font-medium tabular-nums text-foreground">
              {stats.avgResponseLabel}
            </p>
          </div>
          <div className="rounded-md border border-border bg-card p-5">
            <span className="text-[11px] font-semibold uppercase tracking-[0.8px] text-[var(--accent-signal-foreground)]">
              Dispatch Units
            </span>
            <p className="mt-1 text-[32px] font-medium tabular-nums text-foreground">
              {stats.teamsCount}
            </p>
          </div>
        </div>

        {/* Filter Bar */}
        <div className="flex flex-col justify-between gap-6 border-b border-border pb-6 lg:flex-row lg:items-end">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-[12px] font-semibold uppercase tracking-[1.2px] text-[var(--accent-signal-foreground)]">
                {boardBlock.eyebrow}
              </span>
              <span className="rounded-md bg-white px-2 py-0.5 text-[11px] font-semibold uppercase tracking-[0.6px] text-[var(--accent-signal-foreground)]">
                {hasLiveData ? 'Live campus sync' : 'Representative log'}
              </span>
            </div>
            <h2
              id="concerns-tracker-heading"
              className="mt-1 text-[28px] leading-[34px] font-medium tracking-[-0.015em] text-foreground md:text-[38px]"
            >
              {boardBlock.headline}
            </h2>
          </div>

          <div className="grid w-full grid-cols-1 gap-2.5 sm:grid-cols-2 lg:w-auto">
            <div className="relative">
              <label htmlFor="concern-search" className="sr-only">
                Search concerns by keyword, ticket ID, or building
              </label>
              <Search
                className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-muted-foreground"
                aria-hidden="true"
              />
              <input
                id="concern-search"
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search title, building, or ticket..."
                className="w-full rounded-md border border-border bg-white py-2 pr-3 pl-9 text-[14px] text-foreground focus:border-[var(--accent-signal)] focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="concern-category" className="sr-only">
                Filter by unit or category
              </label>
              <select
                id="concern-category"
                value={categoryFilter}
                onChange={(e) => setCategoryFilter(e.target.value)}
                className="w-full rounded-md border border-border bg-white px-3 py-2 text-[14px] text-foreground focus:border-[var(--accent-signal)] focus:outline-none"
              >
                <option value="all">All Service Units</option>
                {categories.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>

        {/* Status Filter Pills */}
        <div className="flex flex-wrap items-center justify-between gap-4 py-5">
          <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Status filters">
            {(
              [
                ['all', 'All Reports'],
                ['progress', 'Triaged & In Progress'],
                ['resolved', 'Resolved'],
                ['open', 'Newly Submitted'],
              ] as const
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                aria-pressed={statusFilter === key}
                onClick={() => setStatusFilter(key)}
                className={`rounded-md px-3.5 py-1.5 text-[12px] font-semibold uppercase tracking-[0.6px] transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-signal)] ${
                  statusFilter === key
                    ? 'bg-[#09090D] text-white'
                    : 'bg-white text-foreground hover:bg-[#E4E4E7]'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          <span className="text-[13px] text-muted-foreground">
            Showing {filteredIssues.length} {filteredIssues.length === 1 ? 'concern' : 'concerns'}
          </span>
        </div>

        {/* Loading / Empty / Split View */}
        {isLoading ? (
          <div className="grid grid-cols-1 gap-4" role="status" aria-busy="true" aria-label="Loading concerns">
            {[0, 1, 2].map((i) => (
              <div key={i} className="h-24 animate-pulse rounded-md bg-[#E4E4E7]/70" />
            ))}
          </div>
        ) : filteredIssues.length === 0 ? (
          <div
            role="status"
            className="rounded-md border border-border bg-white px-6 py-12 text-center"
          >
            <p className="text-[22px] text-foreground">
              No reported concerns match your filters.
            </p>
            <button
              type="button"
              onClick={resetFilters}
              className="pressable mt-4 inline-flex items-center gap-1.5 rounded-md bg-primary px-5 py-2.5 text-[13px] font-medium text-primary-foreground hover:bg-primary hover:text-primary-foreground cursor-pointer"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Reset Filters</span>
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 items-start gap-8 lg:grid-cols-12">
            {/* List (7 cols) */}
            <div className="divide-y divide-border rounded-md border border-border bg-white lg:col-span-7">
              {filteredIssues.map((issue) => {
                const badge = getStatusBadge(issue.status);
                const StatusIcon = badge.icon;
                const selected = inspectedIssue?.id === issue.id;
                return (
                  <button
                    key={issue.id}
                    type="button"
                    aria-pressed={selected}
                    onClick={() => setSelectedIssueId(issue.id)}
                    className={`flex w-full flex-col gap-2 p-5 text-left transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-signal)] ${
                      selected ? 'bg-card ring-1 ring-inset ring-[var(--accent-signal)]' : 'hover:bg-background'
                    }`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-[11px] font-semibold uppercase tracking-[0.8px] text-[var(--accent-signal-foreground)]">
                        {issue.categoryLabel} · {issue.location}
                      </span>
                      <span
                        className={`inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[11px] font-semibold uppercase tracking-[0.6px] ${badge.classes}`}
                      >
                        <StatusIcon className="h-3 w-3" aria-hidden="true" />
                        <span>{badge.label}</span>
                      </span>
                    </div>
                    <h3 className="text-[16px] leading-[22px] font-semibold text-foreground">
                      {issue.title}
                    </h3>
                    <div className="flex flex-wrap items-center gap-4 text-[12px] text-muted-foreground tabular-nums">
                      <span className="inline-flex items-center gap-1">
                        <ThumbsUp className="h-3.5 w-3.5 text-[var(--accent-signal-foreground)]" aria-hidden="true" />
                        {issue.supportVotesCount} student endorsements
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <Users className="h-3.5 w-3.5 text-[var(--accent-signal-foreground)]" aria-hidden="true" />
                        {issue.affectedStudentsCount} impacted
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Selected Case Timeline Inspector (5 cols) */}
            {inspectedIssue && (
              <aside className="rounded-md border border-border bg-card p-6 md:p-7 lg:col-span-5">
                <span className="text-[11px] font-semibold uppercase tracking-[1px] text-[var(--accent-signal-foreground)]">
                  Case Inspector · {inspectedIssue.id}
                </span>
                <h3 className="mt-1.5 text-[24px] leading-[30px] font-medium text-foreground">
                  {inspectedIssue.title}
                </h3>
                <p className="mt-2.5 text-[14px] leading-[22px] text-muted-foreground">
                  {inspectedIssue.description}
                </p>

                <div className="mt-6 border-t border-border pt-5">
                  <span className="text-[11px] font-semibold uppercase tracking-[0.9px] text-[var(--accent-signal-foreground)]">
                    Resolution Stage
                  </span>
                  <ol className="mt-3 space-y-3">
                    {TIMELINE_STAGES.map((stageLabel, idx) => {
                      const activeStep = getStatusBadge(inspectedIssue.status).stepIndex;
                      const reached = idx <= activeStep;
                      return (
                        <li key={stageLabel} className="flex items-center gap-3 text-[14px]">
                          <span
                            aria-hidden="true"
                            className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[11px] font-semibold ${
                              reached
                                ? 'bg-[#09090D] text-[var(--accent-signal)]'
                                : 'border border-border text-muted-foreground'
                            }`}
                          >
                            {idx + 1}
                          </span>
                          <span
                            className={
                              reached ? 'font-semibold text-foreground' : 'text-muted-foreground'
                            }
                          >
                            {stageLabel}
                          </span>
                        </li>
                      );
                    })}
                  </ol>
                </div>

                <div className="mt-6 border-t border-border pt-5">
                  <Link
                    href="/student/my-reports"
                    className="pressable inline-flex w-full items-center justify-center rounded-md bg-primary px-5 py-3 text-[14px] font-medium text-primary-foreground transition-colors hover:bg-primary hover:text-primary-foreground"
                  >
                    Sign in to View My Personal Tickets
                  </Link>
                </div>
              </aside>
            )}
          </div>
        )}
      </div>
    </section>
  );
}
