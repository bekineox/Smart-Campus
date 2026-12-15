'use client';

import React from 'react';
import { MotionConfig } from 'framer-motion';
import { LandingHeader } from './components/LandingHeader';
import { LandingFooter } from './components/LandingFooter';
import { CultureAndArtsSections } from './components/CultureAndArtsSections';
import { SportsHighlightsAndCta } from './components/SportsHighlightsAndCta';
import { UnionContentProvider } from './useUnionContent';

export function CultureArtsSportsPage() {
  return (
    <MotionConfig reducedMotion="user">
      <UnionContentProvider>
        <div className="min-h-screen bg-[#F4F0E8] text-[#142438] antialiased selection:bg-[#B98256] selection:text-[#142438]">
          <LandingHeader activePage="community-culture" />
          <main>
            <CultureAndArtsSections />
            <SportsHighlightsAndCta />
          </main>
          <LandingFooter />
        </div>
      </UnionContentProvider>
    </MotionConfig>
  );
}
