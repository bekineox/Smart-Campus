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
        <div className="min-h-screen bg-background text-foreground antialiased selection:bg-primary selection:text-primary-foreground">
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
