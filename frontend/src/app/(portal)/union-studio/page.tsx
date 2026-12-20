'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  ArrowUpRight,
  CalendarClock,
  CheckCircle2,
  FileText,
  GraduationCap,
  Inbox,
  Layers,
  Megaphone,
  Plus,
  ShieldCheck,
  Sparkles,
  Users,
} from 'lucide-react';
import PageTopbar from '@/components/layout/page-topbar';
import { PageContainer } from '@/components/layout/page-container';
import { Card, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { cmsJsonRequest } from '@/features/union-cms/client-api';
import { StudioAutoRefreshControl } from '@/features/union-cms/components/StudioUiPrimitives';
import {
  type StudioRefreshSource,
  useStudioAutoRefresh,
} from '@/features/union-cms/hooks/use-studio-auto-refresh';
import { UNION_PAGE_SECTIONS } from '@/features/union-cms/catalog-defaults';

interface StudioProposalPreview {
  id?: string;
  clubName?: string;
  category?: string;
  reviewStatus: string;
}

interface StudioEndorsementPreview {
  id?: string;
  studentName?: string;
  status: string;
  opportunity?: { title?: string };
}

interface StudioClubRegistrationPreview {
  id?: string;
  studentName?: string;
  status: string;
  club?: { name?: string };
}

interface StudioMetrics {
  blocksCount: number;
  newsCount: number;
  activitiesCount: number;
  clubsCount: number;
  leadersCount: number;
  opportunitiesCount: number;
  pendingProposalsCount: number;
  pendingEndorsementsCount: number;
  pendingClubRegistrationsCount: number;
  pendingProposals: StudioProposalPreview[];
  pendingEndorsements: StudioEndorsementPreview[];
  pendingClubRegistrations: StudioClubRegistrationPreview[];
}

export default function UnionStudioOverviewPage() {
  const [metrics, setMetrics] = useState<StudioMetrics | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const mountedRef = useRef(true);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  const loadSummary = useCallback(async (source: 'initial' | StudioRefreshSource = 'initial') => {
    try {
      const [blocksRes, newsRes, actRes, clubsRes, leadersRes, oppRes, inboxRes] =
        await Promise.all([
          cmsJsonRequest<{ blocks: unknown[] }>('/api/union-cms/blocks'),
          cmsJsonRequest<{ items: unknown[] }>('/api/union-cms/news'),
          cmsJsonRequest<{ items: unknown[] }>('/api/union-cms/activities'),
          cmsJsonRequest<{ items: unknown[] }>('/api/union-cms/clubs'),
          cmsJsonRequest<{ items: unknown[] }>('/api/union-cms/leaders'),
          cmsJsonRequest<{ items: unknown[] }>('/api/union-cms/opportunities'),
          cmsJsonRequest<{
            clubProposals?: StudioProposalPreview[];
            endorsementRequests?: StudioEndorsementPreview[];
            clubRegistrations?: StudioClubRegistrationPreview[];
          }>('/api/union-cms/inbox'),
        ]);
      if (!mountedRef.current) return;

      const proposals = Array.isArray(inboxRes.clubProposals) ? inboxRes.clubProposals : [];
      const endorsements = Array.isArray(inboxRes.endorsementRequests)
        ? inboxRes.endorsementRequests
        : [];
      const clubRegistrations = Array.isArray(inboxRes.clubRegistrations)
        ? inboxRes.clubRegistrations
        : [];
      const pendingProposals = proposals.filter((p) => p.reviewStatus === 'PENDING');
      const pendingEndorsements = endorsements.filter((e) => e.status === 'PENDING');
      const pendingClubRegistrations = clubRegistrations.filter((r) => r.status === 'PENDING');

      setLoadError(null);
      setMetrics({
        blocksCount: blocksRes.blocks.length,
        newsCount: newsRes.items.length,
        activitiesCount: actRes.items.length,
        clubsCount: clubsRes.items.length,
        leadersCount: leadersRes.items.length,
        opportunitiesCount: oppRes.items.length,
        pendingProposalsCount: pendingProposals.length,
        pendingEndorsementsCount: pendingEndorsements.length,
        pendingClubRegistrationsCount: pendingClubRegistrations.length,
        pendingProposals: pendingProposals.slice(0, 3),
        pendingEndorsements: pendingEndorsements.slice(0, 3),
        pendingClubRegistrations: pendingClubRegistrations.slice(0, 3),
      });
    } catch (err) {
      if (mountedRef.current && source !== 'auto') {
        setLoadError(err instanceof Error ? err.message : 'Unable to load studio summary');
      }
    }
  }, []);

  useEffect(() => {
    void loadSummary('initial');
  }, [loadSummary]);

  const autoRefresh = useStudioAutoRefresh({
    onRefresh: (source) => loadSummary(source),
    initialSynced: metrics !== null,
  });

  const totalPendingInbox =
    (metrics?.pendingProposalsCount ?? 0) +
    (metrics?.pendingEndorsementsCount ?? 0) +
    (metrics?.pendingClubRegistrationsCount ?? 0);

  const customizationPct = metrics
    ? Math.min(100, Math.round((metrics.blocksCount / UNION_PAGE_SECTIONS.length) * 100))
    : 0;

  const workspaceCards = [
    {
      title: 'Pages & Photos',
      description:
        'Replace hero banners, section photography, headlines, and calls to action across Home, About, Community, Activities, and News.',
      href: '/union-studio/pages',
      icon: FileText,
      badge: 'Live copy & media',
      countLabel: metrics ? `${metrics.blocksCount}/${UNION_PAGE_SECTIONS.length} customized` : 'Sections',
    },
    {
      title: 'Newsroom Dispatch',
      description:
        'Publish official union notices, welfare inspection summaries, student features, and upload press imagery.',
      href: '/union-studio/news',
      icon: Megaphone,
      badge: 'Editorial CRUD',
      countLabel: metrics ? `${metrics.newsCount} dispatches` : 'Dispatches',
    },
    {
      title: 'Activities & Gallery',
      description:
        'Schedule upcoming campus events, update registration capacity, archive past highlights, and review student RSVPs.',
      href: '/union-studio/activities',
      icon: CalendarClock,
      badge: 'Events & RSVPs',
      countLabel: metrics ? `${metrics.activitiesCount} events` : 'Events',
    },
    {
      title: 'Clubs & Proposals',
      description:
        'Update chartered society profiles and approve or review student "Start a New Organization" proposals.',
      href: '/union-studio/clubs',
      icon: Users,
      badge:
        metrics && metrics.pendingProposalsCount > 0
          ? `${metrics.pendingProposalsCount} pending`
          : 'Directory & inbox',
      countLabel: metrics ? `${metrics.clubsCount} clubs` : 'Clubs',
    },
    {
      title: 'Leadership Roster',
      description:
        'Maintain elected Student Union Executive portraits, cabinet roles, campus designations, and official bios.',
      href: '/union-studio/leadership',
      icon: ShieldCheck,
      badge: 'Executive cabinet',
      countLabel: metrics ? `${metrics.leadersCount} officers` : 'Roster',
    },
    {
      title: 'Scholarships & Inbox',
      description:
        'Post funded scholarships, internships, and research grants, and process union endorsement requests.',
      href: '/union-studio/opportunities',
      icon: GraduationCap,
      badge:
        metrics && metrics.pendingEndorsementsCount > 0
          ? `${metrics.pendingEndorsementsCount} pending`
          : 'Pathways & requests',
      countLabel: metrics ? `${metrics.opportunitiesCount} pathways` : 'Pathways',
    },
  ];

  const isInitialLoading = metrics === null && !loadError;

  return (
    <>
      <PageTopbar
        title="Union Studio"
        subtitle="Editorial control center for Arba Minch University Student Union"
      />
      <PageContainer>
        {/* Clean Editorial Studio Header */}
        <section className="flex flex-col justify-between gap-4 pb-1 lg:flex-row lg:items-end">
          <div className="max-w-2xl">
            <h1 className="text-[30px] leading-[1.12] font-semibold tracking-[-0.03em] text-foreground sm:text-[34px]">
              Union Studio
            </h1>
            <p className="mt-1.5 max-w-xl text-[13.5px] leading-relaxed text-muted-foreground">
              Publish dispatches, update hero video &amp; photography, customize all 11 public pages, manage campus clubs, and review student submissions.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 lg:justify-end">
            <StudioAutoRefreshControl autoRefresh={autoRefresh} />
            <Link
              href="/"
              target="_blank"
              rel="noopener noreferrer"
              className="floating-pill inline-flex h-9 items-center gap-1.5 rounded-full px-4 text-[13px] font-medium text-foreground transition-colors hover:bg-secondary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <span>View Public Site</span>
              <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
            <Link
              href="/union-studio/news"
              className="inline-flex h-9 items-center gap-1.5 rounded-full bg-primary px-4 text-[13px] font-medium text-primary-foreground shadow-[0_1px_2px_rgba(17,17,16,0.14)] transition-colors hover:bg-[var(--primary-hover)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              <span>New Dispatch</span>
            </Link>
          </div>
        </section>

        {/* Secondary Quick Action Pills */}
        <div className="flex flex-wrap items-center gap-2">
          <Link
            href="/union-studio/pages"
            className="floating-pill inline-flex h-8.5 items-center gap-1.5 rounded-full px-3.5 text-[12.5px] font-medium text-foreground transition-colors hover:bg-secondary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <FileText className="h-3.5 w-3.5 text-muted-foreground" aria-hidden="true" />
            <span>Customize Pages</span>
          </Link>
          <Link
            href="/union-studio/activities"
            className="floating-pill inline-flex h-8.5 items-center gap-1.5 rounded-full px-3.5 text-[12.5px] font-medium text-foreground transition-colors hover:bg-secondary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <CalendarClock className="h-3.5 w-3.5 text-muted-foreground" aria-hidden="true" />
            <span>Schedule Event</span>
          </Link>
          <Link
            href="/union-studio/clubs"
            className="floating-pill inline-flex h-8.5 items-center gap-1.5 rounded-full px-3.5 text-[12.5px] font-medium text-foreground transition-colors hover:bg-secondary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <Users className="h-3.5 w-3.5 text-muted-foreground" aria-hidden="true" />
            <span>Review Clubs</span>
          </Link>
          <span className="ml-auto hidden items-center gap-1.5 rounded-full bg-secondary/80 px-3 py-1 text-[11.5px] font-medium text-muted-foreground sm:inline-flex">
            <Sparkles className="h-3 w-3" aria-hidden="true" />
            AMU Student Union CMS
          </span>
        </div>

        {loadError && (
          <div
            role="alert"
            className="rounded-[18px] border border-destructive/25 bg-destructive/10 px-4 py-3 text-sm text-destructive"
          >
            {loadError}
          </div>
        )}

        {/* Signature Hero Dark KPI + 3 Crisp White Sibling KPI Cards */}
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 sm:gap-4 lg:grid-cols-4">
          <div className="hero-kpi-card overflow-hidden rounded-[22px] p-5">
            <div className="flex items-center justify-between gap-2">
              <p className="text-[12.5px] font-medium opacity-75">Customized Page Sections</p>
              <Layers className="h-4 w-4 opacity-65" aria-hidden="true" />
            </div>
            {isInitialLoading ? (
              <div className="mt-4 space-y-2.5 animate-pulse" aria-busy="true">
                <div className="h-8 w-20 rounded-lg bg-current/15" />
                <div className="h-2 w-full rounded-full bg-current/15" />
              </div>
            ) : (
              <>
                <div className="mt-3 flex flex-wrap items-center gap-2">
                  <span className="text-[32px] font-semibold leading-none tracking-[-0.03em] tabular-nums">
                    {metrics ? metrics.blocksCount : '—'}
                  </span>
                  {metrics && (
                    <span className="inline-flex items-center rounded-full bg-[var(--hero-card-pill-bg)] px-2 py-0.5 text-[11px] font-semibold tabular-nums leading-none text-[var(--hero-card-pill-fg)]">
                      {customizationPct}%
                    </span>
                  )}
                </div>
                <p className="mt-2 text-[12px] opacity-65">
                  of {UNION_PAGE_SECTIONS.length} live sections customized
                </p>
                <div
                  role="progressbar"
                  aria-label="Page customization coverage"
                  aria-valuenow={customizationPct}
                  aria-valuemin={0}
                  aria-valuemax={100}
                  className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-current/15"
                >
                  <div
                    className="h-full rounded-full bg-current transition-all duration-300"
                    style={{ width: `${customizationPct}%` }}
                  />
                </div>
              </>
            )}
          </div>

          <Card className="rounded-[22px] py-0">
            <CardHeader className="p-5">
              <div className="flex items-center justify-between">
                <CardDescription className="text-[12.5px] font-medium">Newsroom &amp; Activities</CardDescription>
                <div className="flex h-8 w-8 items-center justify-center rounded-full bg-secondary text-foreground">
                  <Megaphone className="h-4 w-4" aria-hidden="true" />
                </div>
              </div>
              {isInitialLoading ? (
                <div className="mt-3 space-y-2 animate-pulse" aria-busy="true">
                  <div className="h-8 w-24 rounded-lg bg-muted" />
                  <div className="h-3.5 w-32 rounded bg-muted" />
                </div>
              ) : (
                <>
                  <CardTitle className="mt-2 text-[32px] font-semibold leading-none tracking-[-0.03em] tabular-nums">
                    {metrics ? metrics.newsCount + metrics.activitiesCount : '—'}
                  </CardTitle>
                  <p className="mt-2 text-[12px] text-muted-foreground">
                    {metrics
                      ? `${metrics.newsCount} news · ${metrics.activitiesCount} events`
                      : 'Unavailable'}
                  </p>
                </>
              )}
            </CardHeader>
          </Card>

          <Card className="rounded-[22px] py-0">
            <CardHeader className="p-5">
              <div className="flex items-center justify-between">
                <CardDescription className="text-[12.5px] font-medium">Clubs, Leaders &amp; Grants</CardDescription>
                <div className="flex h-8 w-8 items-center justify-center rounded-full bg-secondary text-foreground">
                  <Users className="h-4 w-4" aria-hidden="true" />
                </div>
              </div>
              {isInitialLoading ? (
                <div className="mt-3 space-y-2 animate-pulse" aria-busy="true">
                  <div className="h-8 w-24 rounded-lg bg-muted" />
                  <div className="h-3.5 w-36 rounded bg-muted" />
                </div>
              ) : (
                <>
                  <CardTitle className="mt-2 text-[32px] font-semibold leading-none tracking-[-0.03em] tabular-nums">
                    {metrics
                      ? metrics.clubsCount + metrics.leadersCount + metrics.opportunitiesCount
                      : '—'}
                  </CardTitle>
                  <p className="mt-2 text-[12px] text-muted-foreground">
                    {metrics
                      ? `${metrics.clubsCount} clubs · ${metrics.leadersCount} leaders · ${metrics.opportunitiesCount} grants`
                      : 'Unavailable'}
                  </p>
                </>
              )}
            </CardHeader>
          </Card>

          <Card className="rounded-[22px] py-0">
            <CardHeader className="p-5">
              <div className="flex items-center justify-between">
                <CardDescription className="text-[12.5px] font-medium">Pending Student Requests</CardDescription>
                <div className="flex h-8 w-8 items-center justify-center rounded-full bg-amber-500/12 text-amber-700 dark:text-amber-300">
                  <Inbox className="h-4 w-4" aria-hidden="true" />
                </div>
              </div>
              {isInitialLoading ? (
                <div className="mt-3 space-y-2 animate-pulse" aria-busy="true">
                  <div className="h-8 w-16 rounded-lg bg-muted" />
                  <div className="h-3.5 w-40 rounded bg-muted" />
                </div>
              ) : (
                <>
                  <CardTitle className="mt-2 text-[32px] font-semibold leading-none tracking-[-0.03em] tabular-nums">
                    {metrics ? totalPendingInbox : '—'}
                  </CardTitle>
                  <p className="mt-2 text-[12px] text-muted-foreground">
                    {metrics
                      ? `${metrics.pendingClubRegistrationsCount} sign-ups · ${metrics.pendingProposalsCount} charters · ${metrics.pendingEndorsementsCount} endorsements`
                      : 'Unavailable'}
                  </p>
                </>
              )}
            </CardHeader>
          </Card>
        </div>

        {/* Actionable Pending Inbox Strip */}
        {metrics && totalPendingInbox > 0 && (
          <section className="mica-surface rounded-[22px] border border-amber-500/25 p-5">
            <div className="flex flex-wrap items-center justify-between gap-2 pb-3.5">
              <div className="flex items-center gap-2">
                <span className="flex h-7 w-7 items-center justify-center rounded-full bg-amber-500/15 text-amber-700 dark:text-amber-300">
                  <Inbox className="h-3.5 w-3.5" aria-hidden="true" />
                </span>
                <h2 className="text-[14px] font-semibold text-foreground">
                  Action Queue · {totalPendingInbox} Student Submission
                  {totalPendingInbox === 1 ? '' : 's'} Pending
                </h2>
              </div>
              <span className="text-[12px] text-muted-foreground">
                Review directly in the Clubs or Scholarships queues
              </span>
            </div>
            <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
              {metrics.pendingProposalsCount > 0 && (
                <div className="elevation-nested flex items-center justify-between gap-3 rounded-[16px] p-4">
                  <div className="min-w-0">
                    <span className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                      Club Charter Proposals ({metrics.pendingProposalsCount})
                    </span>
                    <p className="mt-0.5 truncate text-[13.5px] font-medium text-foreground">
                      {metrics.pendingProposals
                        .map((p) => p.clubName || 'New Club Proposal')
                        .join(', ')}
                    </p>
                  </div>
                  <Link
                    href="/union-studio/clubs"
                    className="inline-flex h-8 shrink-0 items-center gap-1 rounded-full bg-primary px-3.5 text-[12px] font-medium text-primary-foreground transition-colors hover:bg-[var(--primary-hover)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    <span>Review</span>
                    <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </Link>
                </div>
              )}

              {metrics.pendingEndorsementsCount > 0 && (
                <div className="elevation-nested flex items-center justify-between gap-3 rounded-[16px] p-4">
                  <div className="min-w-0">
                    <span className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                      Endorsement Requests ({metrics.pendingEndorsementsCount})
                    </span>
                    <p className="mt-0.5 truncate text-[13.5px] font-medium text-foreground">
                      {metrics.pendingEndorsements
                        .map((e) => e.studentName || 'Student Request')
                        .join(', ')}
                    </p>
                  </div>
                  <Link
                    href="/union-studio/opportunities"
                    className="inline-flex h-8 shrink-0 items-center gap-1 rounded-full bg-primary px-3.5 text-[12px] font-medium text-primary-foreground transition-colors hover:bg-[var(--primary-hover)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    <span>Review</span>
                    <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </Link>
                </div>
              )}

              {metrics.pendingClubRegistrationsCount > 0 && (
                <div className="elevation-nested flex items-center justify-between gap-3 rounded-[16px] p-4">
                  <div className="min-w-0">
                    <span className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                      Club Member Sign-ups ({metrics.pendingClubRegistrationsCount})
                    </span>
                    <p className="mt-0.5 truncate text-[13.5px] font-medium text-foreground">
                      {metrics.pendingClubRegistrations
                        .map((r) =>
                          r.club?.name ? `${r.studentName || 'Student'} (${r.club.name})` : r.studentName || 'Student'
                        )
                        .join(', ')}
                    </p>
                  </div>
                  <Link
                    href="/union-studio/clubs"
                    className="inline-flex h-8 shrink-0 items-center gap-1 rounded-full bg-primary px-3.5 text-[12px] font-medium text-primary-foreground transition-colors hover:bg-[var(--primary-hover)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    <span>Review &amp; Export</span>
                    <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </Link>
                </div>
              )}
            </div>
          </section>
        )}

        {metrics && totalPendingInbox === 0 && (
          <div className="mica-surface flex items-center gap-2.5 rounded-full px-4 py-2.5 text-[12.5px] text-muted-foreground w-fit">
            <CheckCircle2 className="h-4 w-4 shrink-0 text-[var(--color-status-resolved-fg)]" aria-hidden="true" />
            <span>Inbox clear — all club charter proposals and endorsement requests are up to date.</span>
          </div>
        )}

        {/* Workspace Launchpad Grid */}
        <section aria-label="Editorial workspaces">
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
            {workspaceCards.map((card) => {
              const Icon = card.icon;
              return (
                <Link
                  key={card.href}
                  href={card.href}
                  className="elevation-primary group flex flex-col justify-between rounded-[22px] p-5 transition-all duration-150 hover:border-[var(--border-hover)] hover:bg-[var(--surface-hover)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex h-10 w-10 items-center justify-center rounded-full bg-secondary text-foreground transition-colors group-hover:bg-primary group-hover:text-primary-foreground">
                        <Icon className="h-4.5 w-4.5" aria-hidden="true" />
                      </div>
                      <span className="rounded-full bg-secondary px-2.5 py-1 text-[11.5px] font-medium text-muted-foreground">
                        {card.badge}
                      </span>
                    </div>
                    <h2 className="mt-4 text-[16px] font-semibold tracking-tight text-foreground">
                      {card.title}
                    </h2>
                    <p className="mt-1.5 text-[13px] leading-relaxed text-muted-foreground">
                      {card.description}
                    </p>
                  </div>

                  <div className="mt-5 flex items-center justify-between border-t border-border/70 pt-3.5 text-[12.5px]">
                    <span className="font-medium tabular-nums text-muted-foreground">
                      {card.countLabel}
                    </span>
                    <span className="inline-flex items-center gap-1 font-semibold text-foreground">
                      <span>Open</span>
                      <ArrowRight
                        className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5"
                        aria-hidden="true"
                      />
                    </span>
                  </div>
                </Link>
              );
            })}
          </div>
        </section>
      </PageContainer>
    </>
  );
}
