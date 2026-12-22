'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import {
  Check,
  CheckCircle2,
  Clock,
  Copy,
  RotateCcw,
  Search,
  ThumbsUp,
  Users,
  Wrench,
} from 'lucide-react';
import { FALLBACK_PUBLIC_CONCERNS } from '../services-data';
import { useUnionBlock } from '../useUnionContent';
import { usePublicOverview } from '../usePublicOverview';
import { readUrlSearchParam, syncUrlSearchParams } from '../url-query-helpers';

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
      classes: 'bg-[#DEF7E8] text-[#364B41]',
      icon: CheckCircle2,
      stepIndex: 3,
    };
  }
  if (upper === 'IN_PROGRESS') {
    return {
      label: 'In Progress',
      classes: 'bg-[#FFEDE3] text-[#83542C]',
      icon: Wrench,
      stepIndex: 2,
    };
  }
  if (upper === 'TRIAGED' || upper === 'ASSIGNED') {
    return {
      label: 'Routed to Unit',
      classes: 'bg-[#F4F0E8] text-[#142438] border border-[#E6E2DA]',
      icon: Clock,
      stepIndex: 1,
    };
  }
  return {
    label: 'Submitted',
    classes: 'bg-[#F4F0E8] text-[#667085] border border-[#E6E2DA]',
    icon: Clock,
    stepIndex: 0,
  };
}

function formatUpdatedLabel(iso: string | null): string | null {
  if (!iso) return null;
  const parsed = new Date(iso);
  if (Number.isNaN(parsed.getTime())) return null;
  return parsed.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });
}

const TIMELINE_STAGES = [
  'Submitted by Student',
  'Triaged & Routed',
  'Work Dispatched',
  'Verified & Resolved',
] as const;

export function TrackConcernsBoard() {
  const boardBlock = useUnionBlock('services-track', 'board', DEFAULT_TRACK_BOARD);
  const overview = usePublicOverview();
  const isLoading = overview.isLoading;
  const hasLiveData = overview.hasLiveData;
  const stats = overview.stats;
  const issues =
    overview.issues.length > 0 ? overview.issues : FALLBACK_PUBLIC_CONCERNS;

  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'open' | 'progress' | 'resolved'>('all');
  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const [selectedIssueId, setSelectedIssueId] = useState<string>(FALLBACK_PUBLIC_CONCERNS[0].id);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [urlHydrated, setUrlHydrated] = useState(false);

  useEffect(() => {
    const q = readUrlSearchParam('q');
    const st = readUrlSearchParam('status');
    const unit = readUrlSearchParam('unit');
    const ticket = readUrlSearchParam('ticket');
    if (q) setSearchQuery(q);
    if (st === 'open' || st === 'progress' || st === 'resolved') setStatusFilter(st);
    if (unit) setCategoryFilter(unit);
    if (ticket) setSelectedIssueId(ticket);
    setUrlHydrated(true);
  }, []);

  useEffect(() => {
    if (!urlHydrated) return;
    syncUrlSearchParams({
      q: searchQuery.trim() || null,
      status: statusFilter,
      unit: categoryFilter,
      ticket: selectedIssueId || null,
    });
  }, [urlHydrated, searchQuery, statusFilter, categoryFilter, selectedIssueId]);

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

  const lastUpdatedLabel = formatUpdatedLabel(overview.lastUpdatedAt);

  const resetFilters = () => {
    setSearchQuery('');
    setStatusFilter('all');
    setCategoryFilter('all');
  };

  const handleCopyTicket = async (id: string) => {
    if (typeof window === 'undefined' || !navigator.clipboard) return;
    try {
      await navigator.clipboard.writeText(id);
      setCopiedId(id);
      window.setTimeout(() => setCopiedId((prev) => (prev === id ? null : prev)), 1800);
    } catch {
      // Ignore clipboard errors
    }
  };

  const metricItems = [
    {
      label: 'Active Cases',
      value: stats ? String(stats.openCount) : '—',
      accent: 'text-[#83542C]',
    },
    {
      label: 'Verified Resolved',
      value: stats ? String(stats.resolvedCount) : '—',
      accent: 'text-[#364B41]',
    },
    {
      label: 'Median Response',
      value: stats ? stats.avgResponseLabel : '—',
      accent: 'text-[#83542C]',
    },
    {
      label: 'Dispatch Units',
      value: stats ? String(stats.teamsCount) : '—',
      accent: 'text-[#364B41]',
    },
  ];

  return (
    <section
      id="concerns-tracker"
      aria-labelledby="concerns-tracker-heading"
      className="border-b border-[#E6E2DA] bg-[#F4F0E8] py-16 text-[#142438] md:py-24"
    >
      <div className="mx-auto max-w-7xl px-6 md:px-12">
        {/* Summary Metrics */}
        <div className="mb-10 grid grid-cols-2 gap-4 md:grid-cols-4">
          {metricItems.map((metric) => (
            <div key={metric.label} className="rounded-md border border-[#E6E2DA] bg-white p-5">
              <span className={`text-[12px] font-semibold uppercase tracking-[0.8px] ${metric.accent}`}>
                {metric.label}
              </span>
              {isLoading ? (
                <div
                  aria-hidden="true"
                  className="mt-2 h-8 w-20 animate-pulse rounded bg-[#E6E2DA]/70"
                />
              ) : (
                <p className="mt-1 text-[32px] font-medium tabular-nums text-[#142438]">
                  {metric.value}
                </p>
              )}
            </div>
          ))}
        </div>

        {/* Filter Bar */}
        <div className="flex flex-col justify-between gap-6 border-b border-[#E6E2DA] pb-6 lg:flex-row lg:items-end">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-[12px] font-semibold uppercase tracking-[1.2px] text-[#83542C]">
                {boardBlock.eyebrow}
              </span>
              <span className="rounded-md bg-white px-2 py-0.5 text-[12px] font-semibold uppercase tracking-[0.6px] text-[#364B41]">
                {hasLiveData ? 'Live campus sync' : 'Representative log'}
              </span>
              {lastUpdatedLabel && (
                <span className="text-[12px] tabular-nums text-[#667085]">
                  Updated {lastUpdatedLabel}
                </span>
              )}
            </div>
            <h2
              id="concerns-tracker-heading"
              className="mt-1 text-[28px] leading-[34px] font-medium tracking-[-0.015em] text-[#142438] md:text-[38px]"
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
                className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[#667085]"
                aria-hidden="true"
              />
              <input
                id="concern-search"
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search title, building, or ticket..."
                className="w-full rounded-md border border-[#E6E2DA] bg-white py-2 pr-3 pl-9 text-[14px] text-[#142438] focus:border-[#B98256] focus:outline-none"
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
                className="w-full rounded-md border border-[#E6E2DA] bg-white px-3 py-2 text-[14px] text-[#142438] focus:border-[#B98256] focus:outline-none"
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
                className={`rounded-md px-3.5 py-1.5 text-[12px] font-semibold uppercase tracking-[0.6px] transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B98256] ${
                  statusFilter === key
                    ? 'bg-[#142438] text-white'
                    : 'bg-white text-[#142438] hover:bg-[#E6E2DA]'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          <span className="text-[13px] text-[#667085]">
            Showing {filteredIssues.length} {filteredIssues.length === 1 ? 'concern' : 'concerns'}
          </span>
        </div>

        {/* Loading / Empty / Split View */}
        {isLoading ? (
          <div className="grid grid-cols-1 gap-4" role="status" aria-busy="true" aria-label="Loading concerns">
            {[0, 1, 2].map((i) => (
              <div key={i} className="h-24 animate-pulse rounded-md bg-[#E6E2DA]/70" />
            ))}
          </div>
        ) : filteredIssues.length === 0 ? (
          <div
            role="status"
            className="rounded-md border border-[#E6E2DA] bg-white px-6 py-12 text-center"
          >
            <p className="text-[22px] text-[#142438]">
              No reported concerns match your filters.
            </p>
            <button
              type="button"
              onClick={resetFilters}
              className="pressable mt-4 inline-flex items-center gap-1.5 rounded-md bg-[#142438] px-5 py-2.5 text-[13px] font-medium text-white hover:bg-[#B98256] hover:text-[#142438] cursor-pointer"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Reset Filters</span>
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 items-start gap-8 lg:grid-cols-12">
            {/* List (7 cols) */}
            <div className="divide-y divide-[#E6E2DA] rounded-md border border-[#E6E2DA] bg-white lg:col-span-7">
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
                    className={`flex w-full flex-col gap-2 p-5 text-left transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B98256] ${
                      selected ? 'bg-[#FEFCF8] ring-1 ring-inset ring-[#B98256]' : 'hover:bg-[#F4F0E8]/50'
                    }`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-[12px] font-semibold uppercase tracking-[0.8px] text-[#83542C]">
                        {issue.categoryLabel} · {issue.location}
                      </span>
                      <span
                        className={`inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[12px] font-semibold uppercase tracking-[0.6px] ${badge.classes}`}
                      >
                        <StatusIcon className="h-3 w-3" aria-hidden="true" />
                        <span>{badge.label}</span>
                      </span>
                    </div>
                    <h3 className="text-[16px] leading-[22px] font-semibold text-[#142438]">
                      {issue.title}
                    </h3>
                    <div className="flex flex-wrap items-center gap-4 text-[12px] text-[#667085] tabular-nums">
                      <span className="inline-flex items-center gap-1">
                        <ThumbsUp className="h-3.5 w-3.5 text-[#83542C]" aria-hidden="true" />
                        {issue.supportVotesCount} student endorsements
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <Users className="h-3.5 w-3.5 text-[#364B41]" aria-hidden="true" />
                        {issue.affectedStudentsCount} impacted
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Selected Case Timeline Inspector (5 cols) */}
            {inspectedIssue && (
              <aside className="rounded-md border border-[#E6E2DA] bg-white p-6 md:p-7 lg:col-span-5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-[12px] font-semibold uppercase tracking-[1px] text-[#83542C]">
                    Case Inspector · {inspectedIssue.id}
                  </span>
                  <button
                    type="button"
                    onClick={() => void handleCopyTicket(inspectedIssue.id)}
                    aria-label={`Copy ticket ID ${inspectedIssue.id}`}
                    className="inline-flex cursor-pointer items-center gap-1 rounded border border-[#E6E2DA] bg-[#F4F0E8] px-2 py-1 text-[11.5px] font-medium text-[#142438] transition-colors hover:border-[#B98256] hover:text-[#83542C]"
                  >
                    {copiedId === inspectedIssue.id ? (
                      <>
                        <Check className="h-3 w-3 text-[#364B41]" aria-hidden="true" />
                        <span>Copied</span>
                      </>
                    ) : (
                      <>
                        <Copy className="h-3 w-3" aria-hidden="true" />
                        <span>Copy ID</span>
                      </>
                    )}
                  </button>
                </div>
                <h3 className="mt-1.5 text-[24px] leading-[30px] font-medium text-[#142438]">
                  {inspectedIssue.title}
                </h3>
                <p className="mt-2.5 text-[14px] leading-[22px] text-[#223146]">
                  {inspectedIssue.description}
                </p>

                <div className="mt-6 border-t border-[#E6E2DA] pt-5">
                  <span className="text-[12px] font-semibold uppercase tracking-[0.9px] text-[#364B41]">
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
                            className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[12px] font-semibold ${
                              reached
                                ? 'bg-[#142438] text-[#B98256]'
                                : 'border border-[#E6E2DA] text-[#667085]'
                            }`}
                          >
                            {idx + 1}
                          </span>
                          <span
                            className={
                              reached ? 'font-semibold text-[#142438]' : 'text-[#667085]'
                            }
                          >
                            {stageLabel}
                          </span>
                        </li>
                      );
                    })}
                  </ol>
                </div>

                <div className="mt-6 border-t border-[#E6E2DA] pt-5">
                  <Link
                    href="/student/my-reports"
                    className="pressable inline-flex w-full items-center justify-center rounded-md bg-[#142438] px-5 py-3 text-[14px] font-medium text-white transition-colors hover:bg-[#B98256] hover:text-[#142438]"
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
