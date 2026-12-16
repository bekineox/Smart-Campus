'use client';

import { useEffect, useState } from 'react';
import { MotionConfig } from 'framer-motion';
import { LandingHeader } from '@/features/landing/components/LandingHeader';
import {
  AboutHeroSection,
  AboutStorySection,
} from '@/features/landing/components/AboutHeroAndStory';
import { MissionValuesAndMandate } from '@/features/landing/components/MissionValuesAndMandate';
import {
  AllCampusPresidentSection,
  LeadershipAndGovernance,
} from '@/features/landing/components/LeadershipAndGovernance';
import { AboutImpactAndCta } from '@/features/landing/components/AboutImpactAndCta';
import { LandingFooter } from '@/features/landing/components/LandingFooter';
import { UnionContentProvider } from '@/features/landing/useUnionContent';

interface PublicOverviewStatsResponse {
  hasLiveData?: boolean;
  stats?: {
    openCount: number;
    resolvedCount: number;
  };
}

export function AboutPage() {
  const [openIssuesCount, setOpenIssuesCount] = useState(12);
  const [resolvedIssuesCount, setResolvedIssuesCount] = useState(48);

  useEffect(() => {
    if (typeof window === 'undefined' || typeof fetch !== 'function') return;
    const controller = new AbortController();

    fetch('/api/public/overview', { signal: controller.signal })
      .then((res) => (res.ok ? res.json() : null))
      .then((payload: PublicOverviewStatsResponse | null) => {
        if (controller.signal.aborted || !payload) return;
        if (payload.hasLiveData && payload.stats) {
          setOpenIssuesCount(payload.stats.openCount);
          setResolvedIssuesCount(payload.stats.resolvedCount);
        }
      })
      .catch(() => {
        // Retain editorial defaults when offline or during unit renders
      });

    return () => {
      controller.abort();
    };
  }, []);

  return (
    <MotionConfig reducedMotion="user">
      <UnionContentProvider>
        <div className="min-h-screen bg-background text-foreground antialiased selection:bg-primary selection:text-primary-foreground">
          <LandingHeader activePage="about" />

          <main>
            <AboutHeroSection />
            <AllCampusPresidentSection />
            <AboutStorySection />
            <MissionValuesAndMandate />
            <LeadershipAndGovernance showFeaturedPresident={false} />
            <AboutImpactAndCta
              resolvedIssuesCount={resolvedIssuesCount}
              openIssuesCount={openIssuesCount}
            />
          </main>

          <LandingFooter />
        </div>
      </UnionContentProvider>
    </MotionConfig>
  );
}
