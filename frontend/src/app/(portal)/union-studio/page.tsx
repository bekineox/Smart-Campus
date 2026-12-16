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
import Topbar from '@/components/layout/topbar';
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
      <Topbar
        title="Union Studio"
        subtitle="Editorial control center for Arba Minch University Student Union"
      />
      <PageContainer>
        {/* Studio Header */}
        <section className="rounded-xl border border-[var(--surface-mint-border)]/70 bg-gradient-to-br from-card via-card to-[var(--surface-mint)]/45 p-6 shadow-xs sm:p-7">
          <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-center">
            <div className="max-w-2xl">
              <div className="inline-flex items-center gap-1.5 rounded-full border border-[var(--surface-mint-border)]/60 bg-[var(--surface-mint)]/70 px-3 py-1 text-[11px] font-semibold uppercase tracking-wider text-secondary-foreground">
                <Sparkles className="h-3 w-3 text-primary" aria-hidden="true" />
                <span>AMU Student Union CMS</span>
              </div>
              <h1 className="mt-3 font-display text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
                Student Union Content Studio
              </h1>
              <p className="mt-2 max-w-xl text-sm leading-relaxed text-muted-foreground">
                Publish dispatches, update hero video &amp; photography via Cloudinary, customize all 11 public pages, manage campus clubs, and review student submissions.
              </p>
            </div>

            <div className="flex flex-col items-start gap-2.5 lg:items-end">
              <StudioAutoRefreshControl autoRefresh={autoRefresh} />
              <div className="flex flex-wrap items-center gap-2">
                <Link
                  href="/union-studio/pages"
                  className="inline-flex items-center gap-1.5 rounded-lg bg-primary px-4 py-2 text-xs font-semibold text-primary-foreground shadow-xs transition-colors hover:bg-[var(--primary-hover)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  <FileText className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Customize Pages</span>
                </Link>
                <Link
                  href="/union-studio/news"
                  className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-card px-3.5 py-2 text-xs font-medium text-foreground shadow-xs transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  <Plus className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
                  <span>New Dispatch</span>
                </Link>
                <Link
                  href="/union-studio/activities"
                  className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-card px-3.5 py-2 text-xs font-medium text-foreground shadow-xs transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  <CalendarClock className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
                  <span>Schedule Event</span>
                </Link>
                <Link
                  href="/"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-lg border border-primary/25 bg-[var(--surface-mint)]/55 px-3.5 py-2 text-xs font-semibold text-primary transition-colors hover:bg-primary hover:text-primary-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  <span>View Public Website</span>
                  <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                </Link>
              </div>
            </div>
          </div>
        </section>

        {loadError && (
          <div
            role="alert"
            className="rounded-xl border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm text-destructive"
          >
            {loadError}
          </div>
        )}

        {/* KPI Cards */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <Card className="rounded-xl border-border bg-card shadow-xs">
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between">
                <CardDescription className="font-medium">Customized Page Sections</CardDescription>
                <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[var(--surface-mint)] text-primary">
                  <Layers className="h-4 w-4" aria-hidden="true" />
                </div>
              </div>
              {isInitialLoading ? (
                <div className="mt-2 space-y-2 animate-pulse" aria-busy="true">
                  <div className="h-8 w-20 rounded bg-muted" />
                  <div className="h-2 w-full rounded-full bg-muted" />
                </div>
              ) : (
                <>
                  <CardTitle className="mt-1 text-3xl tabular-nums">
                    {metrics ? metrics.blocksCount : '—'}
                    <span className="ml-1.5 text-sm font-normal text-muted-foreground">
                      / {UNION_PAGE_SECTIONS.length} sections
                    </span>
                  </CardTitle>
                  <div
                    role="progressbar"
                    aria-label="Page customization coverage"
                    aria-valuenow={customizationPct}
                    aria-valuemin={0}
                    aria-valuemax={100}
                    className="mt-2.5 h-2 w-full overflow-hidden rounded-full bg-muted"
                  >
                    <div
                      className="h-full rounded-full bg-primary transition-all duration-300"
                      style={{ width: `${customizationPct}%` }}
                    />
                  </div>
                </>
              )}
            </CardHeader>
          </Card>

          <Card className="rounded-xl border-border bg-card shadow-xs">
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between">
                <CardDescription className="font-medium">Newsroom &amp; Activities</CardDescription>
                <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[var(--surface-mint)] text-primary">
                  <Megaphone className="h-4 w-4" aria-hidden="true" />
                </div>
              </div>
              {isInitialLoading ? (
                <div className="mt-2 space-y-2 animate-pulse" aria-busy="true">
                  <div className="h-8 w-24 rounded bg-muted" />
                  <div className="h-3.5 w-32 rounded bg-muted" />
                </div>
              ) : (
                <>
                  <CardTitle className="mt-1 text-3xl tabular-nums">
                    {metrics ? metrics.newsCount + metrics.activitiesCount : '—'}
                    <span className="ml-1.5 text-sm font-normal text-muted-foreground">
                      CMS entries
                    </span>
                  </CardTitle>
                  <p className="mt-1.5 text-xs text-muted-foreground">
                    {metrics
                      ? `${metrics.newsCount} news · ${metrics.activitiesCount} events`
                      : 'Unavailable'}
                  </p>
                </>
              )}
            </CardHeader>
          </Card>

          <Card className="rounded-xl border-border bg-card shadow-xs">
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between">
                <CardDescription className="font-medium">Clubs, Leaders &amp; Grants</CardDescription>
                <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[var(--surface-mint)] text-primary">
                  <Users className="h-4 w-4" aria-hidden="true" />
                </div>
              </div>
              {isInitialLoading ? (
                <div className="mt-2 space-y-2 animate-pulse" aria-busy="true">
                  <div className="h-8 w-24 rounded bg-muted" />
                  <div className="h-3.5 w-36 rounded bg-muted" />
                </div>
              ) : (
                <>
                  <CardTitle className="mt-1 text-3xl tabular-nums">
                    {metrics
                      ? metrics.clubsCount + metrics.leadersCount + metrics.opportunitiesCount
                      : '—'}
                    <span className="ml-1.5 text-sm font-normal text-muted-foreground">
                      directory items
                    </span>
                  </CardTitle>
                  <p className="mt-1.5 text-xs text-muted-foreground">
                    {metrics
                      ? `${metrics.clubsCount} clubs · ${metrics.leadersCount} leaders · ${metrics.opportunitiesCount} grants`
                      : 'Unavailable'}
                  </p>
                </>
              )}
            </CardHeader>
          </Card>

          <Card className="rounded-xl border-border bg-card shadow-xs">
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between">
                <CardDescription className="font-medium">Pending Student Requests</CardDescription>
                <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-amber-500/15 text-amber-700 dark:text-amber-300">
                  <Inbox className="h-4 w-4" aria-hidden="true" />
                </div>
              </div>
              {isInitialLoading ? (
                <div className="mt-2 space-y-2 animate-pulse" aria-busy="true">
                  <div className="h-8 w-16 rounded bg-muted" />
                  <div className="h-3.5 w-40 rounded bg-muted" />
                </div>
              ) : (
                <>
                  <CardTitle className="mt-1 text-3xl tabular-nums">
                    {metrics ? totalPendingInbox : '—'}
                    <span className="ml-1.5 text-sm font-normal text-muted-foreground">
                      awaiting review
                    </span>
                  </CardTitle>
                  <p className="mt-1.5 text-xs text-muted-foreground">
                    {metrics
                      ? `${metrics.pendingClubRegistrationsCount} club sign-ups · ${metrics.pendingProposalsCount} charters · ${metrics.pendingEndorsementsCount} endorsements`
                      : 'Unavailable'}
                  </p>
                </>
              )}
            </CardHeader>
          </Card>
        </div>

        {/* Actionable Pending Inbox Strip (shown when items await review) */}
        {metrics && totalPendingInbox > 0 && (
          <section className="rounded-xl border border-amber-500/30 bg-amber-500/5 p-5">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border/60 pb-3">
              <div className="flex items-center gap-2">
                <Inbox className="h-4 w-4 text-amber-600 dark:text-amber-400" aria-hidden="true" />
                <h2 className="text-sm font-semibold text-foreground">
                  Action Queue · {totalPendingInbox} Student Submission
                  {totalPendingInbox === 1 ? '' : 's'} Pending
                </h2>
              </div>
              <span className="text-xs text-muted-foreground">
                Review directly in the Clubs or Scholarships queues
              </span>
            </div>
            <div className="mt-3 grid grid-cols-1 gap-3 md:grid-cols-2">
              {metrics.pendingProposalsCount > 0 && (
                <div className="flex items-center justify-between gap-3 rounded-lg border border-border bg-card p-3.5 shadow-xs">
                  <div className="min-w-0">
                    <span className="text-[11px] font-semibold uppercase text-primary">
                      Club Charter Proposals ({metrics.pendingProposalsCount})
                    </span>
                    <p className="mt-0.5 truncate text-sm font-medium text-foreground">
                      {metrics.pendingProposals
                        .map((p) => p.clubName || 'New Club Proposal')
                        .join(', ')}
                    </p>
                  </div>
                  <Link
                    href="/union-studio/clubs"
                    className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-border px-3 py-1.5 text-xs font-medium text-foreground transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    <span>Review</span>
                    <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </Link>
                </div>
              )}

              {metrics.pendingEndorsementsCount > 0 && (
                <div className="flex items-center justify-between gap-3 rounded-lg border border-border bg-card p-3.5 shadow-xs">
                  <div className="min-w-0">
                    <span className="text-[11px] font-semibold uppercase text-primary">
                      Endorsement Requests ({metrics.pendingEndorsementsCount})
                    </span>
                    <p className="mt-0.5 truncate text-sm font-medium text-foreground">
                      {metrics.pendingEndorsements
                        .map((e) => e.studentName || 'Student Request')
                        .join(', ')}
                    </p>
                  </div>
                  <Link
                    href="/union-studio/opportunities"
                    className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-border px-3 py-1.5 text-xs font-medium text-foreground transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    <span>Review</span>
                    <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </Link>
                </div>
              )}

              {metrics.pendingClubRegistrationsCount > 0 && (
                <div className="flex items-center justify-between gap-3 rounded-lg border border-border bg-card p-3.5 shadow-xs">
                  <div className="min-w-0">
                    <span className="text-[11px] font-semibold uppercase text-primary">
                      Club Member Sign-ups ({metrics.pendingClubRegistrationsCount})
                    </span>
                    <p className="mt-0.5 truncate text-sm font-medium text-foreground">
                      {metrics.pendingClubRegistrations
                        .map((r) =>
                          r.club?.name ? `${r.studentName || 'Student'} (${r.club.name})` : r.studentName || 'Student'
                        )
                        .join(', ')}
                    </p>
                  </div>
                  <Link
                    href="/union-studio/clubs"
                    className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-border px-3 py-1.5 text-xs font-medium text-foreground transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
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
          <div className="flex items-center gap-2 rounded-xl border border-border bg-card px-4 py-3 text-xs text-muted-foreground shadow-xs">
            <CheckCircle2 className="h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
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
                  className="group flex flex-col justify-between rounded-xl border border-border bg-card p-5 shadow-xs transition-all duration-150 hover:border-primary/45 hover:shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-[var(--surface-mint)] text-primary transition-colors group-hover:bg-primary group-hover:text-primary-foreground">
                        <Icon className="h-5 w-5" aria-hidden="true" />
                      </div>
                      <span className="rounded-full border border-border/80 bg-muted/50 px-2.5 py-0.5 text-[11px] font-medium text-muted-foreground">
                        {card.badge}
                      </span>
                    </div>
                    <h2 className="mt-4 text-base font-semibold text-foreground transition-colors group-hover:text-primary">
                      {card.title}
                    </h2>
                    <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">
                      {card.description}
                    </p>
                  </div>

                  <div className="mt-5 flex items-center justify-between border-t border-border/60 pt-3.5 text-xs">
                    <span className="font-medium tabular-nums text-muted-foreground">
                      {card.countLabel}
                    </span>
                    <span className="inline-flex items-center gap-1 font-semibold text-primary">
                      <span>Open Studio</span>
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
