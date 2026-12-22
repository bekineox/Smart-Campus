'use client';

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
import { PublicOverviewProvider, usePublicOverview } from '@/features/landing/usePublicOverview';

function LandingPageContent() {
  const overview = usePublicOverview();
  const openIssuesCount = overview.stats?.openCount ?? null;
  const resolvedIssuesCount = overview.stats?.resolvedCount ?? null;
  const liveAdvisories = overview.advisories.length > 0 ? [...overview.advisories] : [];

  return (
    <div className="min-h-screen bg-[#F4F0E8] text-[#142438] antialiased selection:bg-[#B98256] selection:text-[#142438]">
      <LandingHeader activePage="home" />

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
  );
}

export function LandingPage() {
  return (
    <MotionConfig reducedMotion="user">
      <UnionContentProvider>
        <PublicOverviewProvider>
          <LandingPageContent />
        </PublicOverviewProvider>
      </UnionContentProvider>
    </MotionConfig>
  );
}
