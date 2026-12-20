'use client';

import { useEffect, useState } from 'react';
import { MotionConfig } from 'framer-motion';
import { LandingHeader } from '@/features/landing/components/LandingHeader';
import { UnionHeroSection } from '@/features/landing/components/UnionHeroSection';
import { UnionAboutSection } from '@/features/landing/components/UnionAboutSection';
import { CommunityClubsSection } from '@/features/landing/components/CommunityClubsSection';
import { RepresentationSection } from '@/features/landing/components/RepresentationSection';
import { EventsActivitiesSection } from '@/features/landing/components/EventsActivitiesSection';
import { NewsDispatchesSection } from '@/features/landing/components/NewsDispatchesSection';
import { OpportunitiesAndCtaSection } from '@/features/landing/components/OpportunitiesAndCtaSection';
import { LandingFooter } from '@/features/landing/components/LandingFooter';
import { UnionContentProvider } from '@/features/landing/useUnionContent';
import type { PublicAdvisoryItem } from '@/features/landing/services-data';

interface PublicOverviewApiResponse {
  hasLiveData?: boolean;
  stats?: {
    openCount: number;
    resolvedCount: number;
  };
  advisories?: PublicAdvisoryItem[];
}

export function LandingPage() {
  const [openIssuesCount, setOpenIssuesCount] = useState<number | null>(null);
  const [resolvedIssuesCount, setResolvedIssuesCount] = useState<number | null>(null);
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

        if (payload.hasLiveData && payload.stats) {
          setOpenIssuesCount(payload.stats.openCount);
          setResolvedIssuesCount(payload.stats.resolvedCount);
        }
      })
      .catch(() => {
        // Retain static defaults when offline or during unit tests
      });

    return () => {
      controller.abort();
    };
  }, []);

  return (
    <MotionConfig reducedMotion="user">
      <UnionContentProvider>
        <div className="min-h-screen bg-[#F4F0E8] text-[#142438] antialiased selection:bg-[#B98256] selection:text-[#142438]">
          <LandingHeader />

          <main>
            <UnionHeroSection
              openIssuesCount={openIssuesCount}
              resolvedIssuesCount={resolvedIssuesCount}
            />
            <UnionAboutSection />
            <CommunityClubsSection />
            <RepresentationSection
              openIssuesCount={openIssuesCount}
              resolvedIssuesCount={resolvedIssuesCount}
            />
            <EventsActivitiesSection />
            <NewsDispatchesSection advisories={liveAdvisories} />
            <OpportunitiesAndCtaSection />
          </main>

          <LandingFooter />
        </div>
      </UnionContentProvider>
    </MotionConfig>
  );
}
