'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  ArrowUpRight,
  CalendarClock,
  FileText,
  GraduationCap,
  Inbox,
  Megaphone,
  ShieldCheck,
  Users,
} from 'lucide-react';
import Topbar from '@/components/layout/topbar';
import { PageContainer } from '@/components/layout/page-container';
import { Card, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { cmsJsonRequest } from '@/features/union-cms/client-api';
import { UNION_PAGE_SECTIONS } from '@/features/union-cms/catalog-defaults';

interface StudioMetrics {
  blocksCount: number;
  newsCount: number;
  activitiesCount: number;
  clubsCount: number;
  leadersCount: number;
  opportunitiesCount: number;
  pendingProposalsCount: number;
  pendingEndorsementsCount: number;
}

const STUDIO_WORKSPACE_CARDS = [
  {
    title: 'Pages & Photos',
    description:
      'Replace hero banners, section photography, headlines, and calls to action across Home, About, Community, Activities, and News.',
    href: '/union-studio/pages',
    icon: FileText,
    badge: 'Live copy & media',
  },
  {
    title: 'Newsroom Dispatch',
    description:
      'Publish official union notices, welfare inspection summaries, student features, and upload press imagery.',
    href: '/union-studio/news',
    icon: Megaphone,
    badge: 'Editorial CRUD',
  },
  {
    title: 'Activities & Gallery',
    description:
      'Schedule upcoming campus events, update registration capacity, archive past highlights, and review student RSVPs.',
    href: '/union-studio/activities',
    icon: CalendarClock,
    badge: 'Events & RSVPs',
  },
  {
    title: 'Clubs & Proposals',
    description:
      'Update chartered society profiles and approve or review student "Start a New Organization" proposals.',
    href: '/union-studio/clubs',
    icon: Users,
    badge: 'Directory & inbox',
  },
  {
    title: 'Leadership Roster',
    description:
      'Maintain elected Student Union Executive portraits, cabinet roles, campus designations, and official bios.',
    href: '/union-studio/leadership',
    icon: ShieldCheck,
    badge: 'Executive cabinet',
  },
  {
    title: 'Scholarships & Inbox',
    description:
      'Post funded scholarships, internships, and research grants, and process union endorsement requests.',
    href: '/union-studio/opportunities',
    icon: GraduationCap,
    badge: 'Pathways & requests',
  },
] as const;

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
              clubProposals: Array<{ reviewStatus: string }>;
              endorsementRequests: Array<{ status: string }>;
            }>('/api/union-cms/inbox'),
          ]);
        if (!active) return;
        setMetrics({
          blocksCount: blocksRes.blocks.length,
          newsCount: newsRes.items.length,
          activitiesCount: actRes.items.length,
          clubsCount: clubsRes.items.length,
          leadersCount: leadersRes.items.length,
          opportunitiesCount: oppRes.items.length,
          pendingProposalsCount: inboxRes.clubProposals.filter((p) => p.reviewStatus === 'PENDING')
            .length,
          pendingEndorsementsCount: inboxRes.endorsementRequests.filter(
            (e) => e.status === 'PENDING'
          ).length,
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
    (metrics?.pendingProposalsCount ?? 0) + (metrics?.pendingEndorsementsCount ?? 0);

  return (
    <>
      <Topbar
        title="Union Studio"
        subtitle="Editorial control center for Arba Minch University Student Union"
      />
      <PageContainer>
        <div className="flex flex-col justify-between gap-4 border-b border-border pb-6 sm:flex-row sm:items-center">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-foreground">
              Student Union Content Studio
            </h1>
            <p className="mt-1 text-sm text-muted-foreground">
              Update website photos, headlines, dispatches, campus events, leadership portraits, and
              student submissions from one workspace.
            </p>
          </div>
          <Link
            href="/"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex shrink-0 items-center gap-1.5 rounded-md border border-border bg-card px-4 py-2 text-sm font-medium text-foreground transition-colors hover:bg-muted"
          >
            <span>View Public Website</span>
            <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>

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
            <CardHeader className="pb-2">
              <CardDescription>Customized Page Sections</CardDescription>
              <CardTitle className="text-3xl tabular-nums">
                {metrics ? metrics.blocksCount : '—'}
                <span className="ml-1.5 text-sm font-normal text-muted-foreground">
                  / {UNION_PAGE_SECTIONS.length} sections
                </span>
              </CardTitle>
            </CardHeader>
          </Card>

          <Card>
            <CardHeader className="pb-2">
              <CardDescription>Newsroom &amp; Activities</CardDescription>
              <CardTitle className="text-3xl tabular-nums">
                {metrics ? metrics.newsCount + metrics.activitiesCount : '—'}
                <span className="ml-1.5 text-sm font-normal text-muted-foreground">
                  CMS entries
                </span>
              </CardTitle>
            </CardHeader>
          </Card>

          <Card>
            <CardHeader className="pb-2">
              <CardDescription>Clubs, Leaders &amp; Grants</CardDescription>
              <CardTitle className="text-3xl tabular-nums">
                {metrics
                  ? metrics.clubsCount + metrics.leadersCount + metrics.opportunitiesCount
                  : '—'}
                <span className="ml-1.5 text-sm font-normal text-muted-foreground">
                  directory items
                </span>
              </CardTitle>
            </CardHeader>
          </Card>

          <Card>
            <CardHeader className="pb-2">
              <CardDescription className="flex items-center gap-1.5">
                <Inbox className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
                <span>Pending Student Requests</span>
              </CardDescription>
              <CardTitle className="text-3xl tabular-nums">
                {metrics ? totalPendingInbox : '—'}
                <span className="ml-1.5 text-sm font-normal text-muted-foreground">
                  awaiting review
                </span>
              </CardTitle>
            </CardHeader>
          </Card>
        </div>

        {/* Workspace Cards */}
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {STUDIO_WORKSPACE_CARDS.map((card) => {
            const Icon = card.icon;
            return (
              <Link
                key={card.href}
                href={card.href}
                className="group rounded-xl border border-border bg-card p-5 transition-colors hover:border-primary/50 hover:bg-muted/30"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10 text-primary">
                    <Icon className="h-5 w-5" aria-hidden="true" />
                  </div>
                  <span className="rounded bg-muted px-2.5 py-0.5 text-[11px] font-medium text-muted-foreground">
                    {card.badge}
                  </span>
                </div>
                <h2 className="mt-4 text-base font-semibold text-foreground group-hover:text-primary">
                  {card.title}
                </h2>
                <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">
                  {card.description}
                </p>
              </Link>
            );
          })}
        </div>
      </PageContainer>
    </>
  );
}
