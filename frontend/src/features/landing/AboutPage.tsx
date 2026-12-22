'use client';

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
import { PublicOverviewProvider, usePublicOverview } from '@/features/landing/usePublicOverview';

const ABOUT_JUMP_LINKS = [
  { label: 'Our Story', href: '#our-story' },
  { label: 'Mission & Values', href: '#mission-vision-values' },
  { label: 'What We Stand For', href: '#what-we-stand-for' },
  { label: 'Leadership', href: '#leadership' },
  { label: 'Impact', href: '#impact' },
] as const;

function AboutPageContent() {
  const overview = usePublicOverview();
  const openIssuesCount = overview.stats?.openCount ?? null;
  const resolvedIssuesCount = overview.stats?.resolvedCount ?? null;

  return (
    <div className="min-h-screen bg-[#F4F0E8] text-[#142438] antialiased selection:bg-[#B98256] selection:text-[#142438]">
      <LandingHeader activePage="about" />

      <main>
        <AboutHeroSection />

        <nav
          aria-label="About page sections"
          className="border-b border-[#E6E2DA] bg-white/95 backdrop-blur-sm"
        >
          <div className="mx-auto flex max-w-7xl items-center gap-2 overflow-x-auto px-6 py-3 md:px-12">
            <span className="shrink-0 pr-2 text-[11.5px] font-semibold uppercase tracking-[0.12em] text-[#83542C]">
              Jump to
            </span>
            {ABOUT_JUMP_LINKS.map((item) => (
              <a
                key={item.href}
                href={item.href}
                className="shrink-0 rounded-md border border-[#E6E2DA] bg-[#F4F0E8]/70 px-3 py-1.5 text-[12.5px] font-medium text-[#142438] transition-colors hover:border-[#B98256] hover:bg-white hover:text-[#83542C] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B98256]"
              >
                {item.label}
              </a>
            ))}
          </div>
        </nav>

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
  );
}

export function AboutPage() {
  return (
    <MotionConfig reducedMotion="user">
      <UnionContentProvider>
        <PublicOverviewProvider>
          <AboutPageContent />
        </PublicOverviewProvider>
      </UnionContentProvider>
    </MotionConfig>
  );
}
