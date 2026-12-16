'use client';

import React from 'react';
import { MotionConfig } from 'framer-motion';
import { LandingHeader } from './components/LandingHeader';
import { LandingFooter } from './components/LandingFooter';
import { ActivitiesHeroAndFeatured } from './components/ActivitiesHeroAndFeatured';
import { ActivitiesDirectorySection } from './components/ActivitiesDirectorySection';
import { ActivitiesCalendarSection } from './components/ActivitiesCalendarSection';
import { ActivitiesGetInvolvedAndPast } from './components/ActivitiesGetInvolvedAndPast';
import { UnionContentProvider } from './useUnionContent';

export function ActivitiesPage() {
  return (
    <MotionConfig reducedMotion="user">
      <UnionContentProvider>
        <div className="min-h-screen bg-[#F4F0E8] text-[#142438] antialiased selection:bg-[#B98256] selection:text-[#142438]">
          <LandingHeader activePage="activities" />
          <main>
            <ActivitiesHeroAndFeatured />
            <ActivitiesDirectorySection />
            <ActivitiesCalendarSection />
            <ActivitiesGetInvolvedAndPast />
          </main>
          <LandingFooter />
        </div>
      </UnionContentProvider>
    </MotionConfig>
  );
}
