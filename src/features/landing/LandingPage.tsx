'use client';

import { useEffect, useState } from 'react';
import { MotionConfig } from 'framer-motion';
import { LandingHeader } from '@/features/landing/components/LandingHeader';
import { UnionHeroSection } from '@/features/landing/components/UnionHeroSection';
import { CorePillarsGrid } from '@/features/landing/components/CorePillarsGrid';
import { EventsAndClubsSection } from '@/features/landing/components/EventsAndClubsSection';
import { StudentVoiceSection } from '@/features/landing/components/StudentVoiceSection';
import {
  CampusCareShowcaseSection,
  type LiveIssueOverviewState,
} from '@/features/landing/components/CampusCareShowcaseSection';
import { RepsAndResourcesSection } from '@/features/landing/components/RepsAndResourcesSection';
import { LandingFooter } from '@/features/landing/components/LandingFooter';
import {
  BOARD_ISSUES,
  CLUB_DIRECTORY,
  STUDENT_PROPOSALS,
  UPCOMING_EVENTS,
  type BoardIssueCard,
  type PublicAdvisoryItem,
} from '@/features/landing/union-data';

interface PublicOverviewApiResponse {
  hasLiveData?: boolean;
  stats?: {
    openCount: number;
    resolvedCount: number;
    teamsCount: number;
    avgResponseLabel: string;
  };
  categories?: Array<{ value: string; label: string }>;
  issues?: Array<{
    id: string;
    title: string;
    description: string;
    category: string;
    categoryLabel: string;
    status: string;
    location: string;
    supportVotesCount: number;
    affectedStudentsCount: number;
    updatedAt: string;
  }>;
  advisories?: PublicAdvisoryItem[];
}

function mapApiIssueToBoardCard(
  item: NonNullable<PublicOverviewApiResponse['issues']>[number]
): BoardIssueCard {
  const upperStatus = item.status.toUpperCase();
  const statusText: BoardIssueCard['status'] =
    upperStatus === 'RESOLVED'
      ? 'Resolved'
      : upperStatus === 'IN_PROGRESS'
        ? 'In progress'
        : upperStatus === 'ASSIGNED'
          ? 'Assigned'
          : 'Investigating';

  const statusStyle: BoardIssueCard['statusStyle'] =
    upperStatus === 'RESOLVED'
      ? 'primary'
      : upperStatus === 'IN_PROGRESS' || upperStatus === 'VERIFICATION'
        ? 'secondary'
        : 'neutral';

  const lowerLoc = item.location.toLowerCase();
  const icon: BoardIssueCard['icon'] = lowerLoc.includes('library')
    ? 'library'
    : lowerLoc.includes('cafeteria') || lowerLoc.includes('dining')
      ? 'restaurant'
      : lowerLoc.includes('science') || lowerLoc.includes('lecture') || lowerLoc.includes('lab')
        ? 'school'
        : 'apartment';

  const followers = Math.max(
    item.affectedStudentsCount || 0,
    item.supportVotesCount || 0,
    1
  );

  const diffMins = Math.max(
    1,
    Math.round((Date.now() - new Date(item.updatedAt).getTime()) / 60000)
  );
  const updatedLabel =
    diffMins < 60
      ? `Updated ${diffMins} min ago`
      : diffMins < 1440
        ? `Updated ${Math.round(diffMins / 60)}h ago`
        : `Updated ${Math.round(diffMins / 1440)}d ago`;

  return {
    id: item.id,
    status: statusText,
    statusStyle,
    updated: updatedLabel,
    title: item.title,
    description: item.description,
    location: item.location,
    category: item.categoryLabel as BoardIssueCard['category'],
    footerMeta:
      statusText === 'Resolved'
        ? 'Verified / Resolved'
        : `${followers} student${followers === 1 ? '' : 's'} affected`,
    isVerified: statusText === 'Resolved',
    icon,
  };
}

export function LandingPage() {
  const [liveOverview, setLiveOverview] = useState<LiveIssueOverviewState | null>(null);
  const [liveAdvisories, setLiveAdvisories] = useState<PublicAdvisoryItem[]>([]);

  useEffect(() => {
    if (typeof window === 'undefined' || typeof fetch !== 'function') return;
    const controller = new AbortController();

    fetch('/api/public/overview', { signal: controller.signal })
      .then((res) => (res.ok ? res.json() : null))
      .then((payload: PublicOverviewApiResponse | null) => {
        if (controller.signal.aborted || !payload) return;

        if (Array.isArray(payload.advisories) && payload.advisories.length > 0) {
          setLiveAdvisories(payload.advisories);
        }

        if (!payload.hasLiveData || !payload.stats) return;

        const mappedIssues = (payload.issues ?? []).map(mapApiIssueToBoardCard);
        const liveCategories = Array.from(
          new Set([
            'All areas',
            ...(payload.categories?.map((c) => c.label) ?? []),
            ...mappedIssues.map((i) => i.category),
          ])
        );

        setLiveOverview({
          openCount: payload.stats.openCount,
          resolvedCount: payload.stats.resolvedCount,
          teamsCount: payload.stats.teamsCount,
          avgResponseLabel: payload.stats.avgResponseLabel,
          categories: liveCategories,
          issues: mappedIssues.length > 0 ? mappedIssues : BOARD_ISSUES,
        });
      })
      .catch(() => {
        // Retain static preview data when offline, aborted, or during unit renders
      });

    return () => {
      controller.abort();
    };
  }, []);

  const openIssuesCount = liveOverview ? liveOverview.openCount : 12;
  const resolvedIssuesCount = liveOverview ? liveOverview.resolvedCount : 48;

  return (
    <MotionConfig reducedMotion="user">
      <div className="min-h-screen bg-[#FAFAFA] text-[#0A0F0E] antialiased selection:bg-[#0F6B5B]/15 selection:text-[#0A0F0E] [--background:#FAFAFA] [--foreground:#0A0F0E] [--card:#FFFFFF] [--card-foreground:#0A0F0E] [--primary:#0F6B5B] [--primary-hover:#0B5245] [--primary-foreground:#FFFFFF] [--secondary:#F2F5F4] [--secondary-foreground:#1F2D29] [--muted:#F4F6F5] [--muted-foreground:#52605C] [--accent:#E6F4F0] [--accent-foreground:#0B3B32] [--border:#E4E7E6] [--input:#E4E7E6] [--ring:#0F6B5B]">
        <LandingHeader />

        <main id="top" className="w-full">
          <div className="mx-auto w-full max-w-[1280px] border-[#E4E7E6] bg-white sm:border-x">
            <UnionHeroSection
              advisories={liveAdvisories}
              hasLiveAdvisories={liveAdvisories.length > 0}
              openIssuesCount={openIssuesCount}
              resolvedIssuesCount={resolvedIssuesCount}
            />

            <CorePillarsGrid
              eventsCount={UPCOMING_EVENTS.length}
              clubsCount={CLUB_DIRECTORY.length}
              proposalsCount={STUDENT_PROPOSALS.length}
              resolvedIssuesCount={resolvedIssuesCount}
              openIssuesCount={openIssuesCount}
            />

            <EventsAndClubsSection />

            <StudentVoiceSection />
          </div>

          {/* Full-bleed High-Contrast Obsidian Showcase Band (Stripe / Vercel / Netlify rhythm) */}
          <CampusCareShowcaseSection liveOverview={liveOverview} />

          <div className="mx-auto w-full max-w-[1280px] border-[#E4E7E6] bg-white sm:border-x">
            <RepsAndResourcesSection />
          </div>
        </main>

        <LandingFooter />
      </div>
    </MotionConfig>
  );
}
