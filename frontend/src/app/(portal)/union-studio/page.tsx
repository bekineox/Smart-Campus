'use client';

import React, { useEffect, useState } from 'react';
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

  useEffect(() => {
    let active = true;
    async function loadSummary() {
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
        if (!active) return;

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
        if (active) {
          setLoadError(err instanceof Error ? err.message : 'Unable to load studio summary');
        }
      }
    }
    void loadSummary();
    return () => {
      active = false;
    };
  }, []);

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

  return (
    <>
      <Topbar
        title="Union Studio"
        subtitle="Editorial control center for Arba Minch University Student Union"
      />
      <PageContainer>
        {/* Command Banner */}
        <section className="rounded-xl border border-border bg-card p-6 shadow-xs">
          <div className="flex flex-col justify-between gap-5 lg:flex-row lg:items-center">
            <div className="max-w-2xl">
              <div className="inline-flex items-center gap-1.5 rounded-full bg-primary/10 px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wider text-primary">
                <Sparkles className="h-3 w-3" aria-hidden="true" />
                <span>AMU Student Union CMS</span>
              </div>
              <h1 className="mt-2.5 text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
                Student Union Content Studio
              </h1>
              <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">
                Publish dispatches, update hero photography with drag-and-drop Cloudinary uploads,
                manage campus events and clubs, and process incoming student submissions.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <Link
                href="/union-studio/news"
                className="inline-flex items-center gap-1.5 rounded-lg bg-primary px-4 py-2 text-xs font-semibold text-primary-foreground transition-colors hover:bg-primary/90"
              >
                <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                <span>New Dispatch</span>
              </Link>
              <Link
                href="/union-studio/activities"
                className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-background px-3.5 py-2 text-xs font-medium text-foreground transition-colors hover:bg-muted"
              >
                <CalendarClock className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
                <span>Schedule Event</span>
              </Link>
              <Link
                href="/"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-background px-3.5 py-2 text-xs font-medium text-foreground transition-colors hover:bg-muted"
              >
                <span>View Public Website</span>
                <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            </div>
          </div>
        </section>

        {loadError && (
          <div
            role="alert"
            className="rounded-lg border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm text-destructive"
          >
            {loadError}
          </div>
        )}

        {/* KPI Cards */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <Card>
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between">
                <CardDescription>Customized Page Sections</CardDescription>
                <Layers className="h-4 w-4 text-primary" aria-hidden="true" />
              </div>
              <CardTitle className="text-3xl tabular-nums">
                {metrics ? metrics.blocksCount : '—'}
                <span className="ml-1.5 text-sm font-normal text-muted-foreground">
                  / {UNION_PAGE_SECTIONS.length} sections
                </span>
              </CardTitle>
              <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-muted">
                <div
                  className="h-full rounded-full bg-primary transition-all duration-300"
                  style={{ width: `${customizationPct}%` }}
                />
              </div>
            </CardHeader>
          </Card>

          <Card>
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between">
                <CardDescription>Newsroom &amp; Activities</CardDescription>
                <Megaphone className="h-4 w-4 text-primary" aria-hidden="true" />
              </div>
              <CardTitle className="text-3xl tabular-nums">
                {metrics ? metrics.newsCount + metrics.activitiesCount : '—'}
                <span className="ml-1.5 text-sm font-normal text-muted-foreground">
                  CMS entries
                </span>
              </CardTitle>
              <p className="mt-1 text-xs text-muted-foreground">
                {metrics
                  ? `${metrics.newsCount} news · ${metrics.activitiesCount} events`
                  : 'Loading counts...'}
              </p>
            </CardHeader>
          </Card>

          <Card>
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between">
                <CardDescription>Clubs, Leaders &amp; Grants</CardDescription>
                <Users className="h-4 w-4 text-primary" aria-hidden="true" />
              </div>
              <CardTitle className="text-3xl tabular-nums">
                {metrics
                  ? metrics.clubsCount + metrics.leadersCount + metrics.opportunitiesCount
                  : '—'}
                <span className="ml-1.5 text-sm font-normal text-muted-foreground">
                  directory items
                </span>
              </CardTitle>
              <p className="mt-1 text-xs text-muted-foreground">
                {metrics
                  ? `${metrics.clubsCount} clubs · ${metrics.leadersCount} leaders · ${metrics.opportunitiesCount} grants`
                  : 'Loading counts...'}
              </p>
            </CardHeader>
          </Card>

          <Card>
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between">
                <CardDescription>Pending Student Requests</CardDescription>
                <Inbox className="h-4 w-4 text-primary" aria-hidden="true" />
              </div>
              <CardTitle className="text-3xl tabular-nums">
                {metrics ? totalPendingInbox : '—'}
                <span className="ml-1.5 text-sm font-normal text-muted-foreground">
                  awaiting review
                </span>
              </CardTitle>
              <p className="mt-1 text-xs text-muted-foreground">
                {metrics
                  ? `${metrics.pendingClubRegistrationsCount} club sign-ups · ${metrics.pendingProposalsCount} charters · ${metrics.pendingEndorsementsCount} endorsements`
                  : 'Checking inbox...'}
              </p>
            </CardHeader>
          </Card>
        </div>

        {/* Actionable Pending Inbox Strip (shown when items await review) */}
        {metrics && totalPendingInbox > 0 && (
          <section className="rounded-xl border border-amber-500/30 bg-amber-500/5 p-5">
            <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-border/60">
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
                <div className="flex items-center justify-between gap-3 rounded-lg border border-border bg-card p-3.5">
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
                    className="inline-flex shrink-0 items-center gap-1 rounded-md border border-border px-3 py-1.5 text-xs font-medium text-foreground hover:bg-muted"
                  >
                    <span>Review</span>
                    <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </Link>
                </div>
              )}

              {metrics.pendingEndorsementsCount > 0 && (
                <div className="flex items-center justify-between gap-3 rounded-lg border border-border bg-card p-3.5">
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
                    className="inline-flex shrink-0 items-center gap-1 rounded-md border border-border px-3 py-1.5 text-xs font-medium text-foreground hover:bg-muted"
                  >
                    <span>Review</span>
                    <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </Link>
                </div>
              )}

              {metrics.pendingClubRegistrationsCount > 0 && (
                <div className="flex items-center justify-between gap-3 rounded-lg border border-border bg-card p-3.5">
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
                    className="inline-flex shrink-0 items-center gap-1 rounded-md border border-border px-3 py-1.5 text-xs font-medium text-foreground hover:bg-muted"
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
          <div className="flex items-center gap-2 rounded-xl border border-border bg-card px-4 py-3 text-xs text-muted-foreground">
            <CheckCircle2 className="h-4 w-4 text-primary" aria-hidden="true" />
            <span>Inbox clear — all club charter proposals and endorsement requests are up to date.</span>
          </div>
        )}

        {/* Workspace Launchpad Grid */}
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {workspaceCards.map((card) => {
            const Icon = card.icon;
            return (
              <Link
                key={card.href}
                href={card.href}
                className="group flex flex-col justify-between rounded-xl border border-border bg-card p-5 transition-all hover:border-primary/50 hover:shadow-sm"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10 text-primary transition-colors group-hover:bg-primary group-hover:text-primary-foreground">
                      <Icon className="h-5 w-5" aria-hidden="true" />
                    </div>
                    <span className="rounded-md bg-muted px-2.5 py-1 text-[11px] font-medium text-muted-foreground">
                      {card.badge}
                    </span>
                  </div>
                  <h2 className="mt-4 text-base font-semibold text-foreground group-hover:text-primary">
                    {card.title}
                  </h2>
                  <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">
                    {card.description}
                  </p>
                </div>

                <div className="mt-4 flex items-center justify-between border-t border-border/60 pt-3 text-xs">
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
      </PageContainer>
    </>
  );
}
