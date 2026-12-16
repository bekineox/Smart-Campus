'use client';

import React from 'react';
import Link from 'next/link';
import { motion, MotionConfig, useReducedMotion } from 'framer-motion';
import { LandingHeader } from './components/LandingHeader';
import { LandingFooter } from './components/LandingFooter';
import { PastActivitiesArchiveSection } from './components/PastActivitiesArchiveSection';
import { PastHighlightsGalleryAndCta } from './components/PastHighlightsGalleryAndCta';
import { EASE_OUT } from './union-data';
import { UnionContentProvider, useUnionBlock } from './useUnionContent';

const DEFAULT_PAST_HERO = {
  headline: 'Moments worth remembering.',
  subheadline:
    'Explore the experiences, achievements and memories that bring our university community together.',
  imageUrl: '/images/union/activities-past-hero.jpg',
  imageAlt: 'University students celebrating together outdoors on campus',
};

function PastActivitiesHeroSection() {
  const reduceMotion = useReducedMotion();
  const hero = useUnionBlock('activities-past', 'hero', DEFAULT_PAST_HERO);

  return (
    <section className="relative flex min-h-[75vh] items-end overflow-hidden bg-[#09090D] text-white">
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        <img
          src={hero.imageUrl}
          alt={hero.imageAlt}
          className="h-full w-full object-cover opacity-65"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-t from-[#09090D] via-[#111116]/80 to-[#09090D]/55"
        />
      </div>

      <div className="relative z-10 mx-auto w-full max-w-7xl px-6 pt-32 pb-16 md:px-12 md:pb-24">
        <motion.div
          initial={reduceMotion ? false : { opacity: 0, transform: 'translateY(14px)' }}
          animate={{ opacity: 1, transform: 'translateY(0px)' }}
          transition={{ duration: 0.65, ease: EASE_OUT }}
          className="flex max-w-3xl flex-col gap-4"
        >
          <nav
            aria-label="Breadcrumb"
            className="flex flex-wrap items-center gap-2 text-[12px] font-semibold uppercase tracking-[1.2px]"
          >
            <Link href="/" className="text-zinc-300 transition-colors hover:text-[#93C5FD]">
              Home
            </Link>
            <span className="text-[#93C5FD]" aria-hidden="true">
              /
            </span>
            <Link
              href="/activities"
              className="text-zinc-300 transition-colors hover:text-[#93C5FD]"
            >
              Activities
            </Link>
            <span className="text-[#93C5FD]" aria-hidden="true">
              /
            </span>
            <span className="text-[#93C5FD]">Past Activities</span>
          </nav>

          <h1 className="text-balance text-[34px] leading-[1.12] font-medium tracking-[-0.02em] text-white md:text-[64px] md:leading-[70px]">
            {hero.headline}
          </h1>

          <p className="max-w-2xl text-pretty text-[17px] leading-[28px] text-zinc-300 sm:text-[18px]">
            {hero.subheadline}
          </p>
        </motion.div>
      </div>
    </section>
  );
}

export function PastActivitiesPage() {
  return (
    <MotionConfig reducedMotion="user">
      <UnionContentProvider>
        <div className="min-h-screen bg-background text-foreground antialiased selection:bg-primary selection:text-primary-foreground">
          <LandingHeader activePage="activities" />
          <main>
            <PastActivitiesHeroSection />
            <PastActivitiesArchiveSection />
            <PastHighlightsGalleryAndCta />
          </main>
          <LandingFooter />
        </div>
      </UnionContentProvider>
    </MotionConfig>
  );
}
