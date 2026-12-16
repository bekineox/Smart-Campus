'use client';

import React from 'react';
import Link from 'next/link';
import { motion, MotionConfig, useReducedMotion } from 'framer-motion';
import { LandingHeader } from './components/LandingHeader';
import { LandingFooter } from './components/LandingFooter';
import { NewsFeaturedAndBulletins } from './components/NewsFeaturedAndBulletins';
import { NewsArchiveAndAlerts } from './components/NewsArchiveAndAlerts';
import { EASE_OUT } from './union-data';
import { UnionContentProvider, useUnionBlock } from './useUnionContent';

const DEFAULT_NEWS_HERO = {
  headline: 'The AMU Student Dispatch.',
  subheadline:
    'Official union notices, welfare inspection summaries, campus operational bulletins, and student-led innovation stories across Arba Minch University.',
  ctaLabel: 'Read Featured Notice',
  ctaHref: '#featured-dispatch',
  secondaryCtaLabel: 'Browse Full Archive',
  secondaryCtaHref: '#news-archive',
  imageUrl: '/images/union/news-library.jpg',
  imageAlt: 'Students collaborating at the Arba Minch University library plaza',
};

function NewsHeroSection() {
  const reduceMotion = useReducedMotion();
  const hero = useUnionBlock('news', 'hero', DEFAULT_NEWS_HERO);

  return (
    <section className="relative flex min-h-[70vh] items-end overflow-hidden bg-[#09090D] text-white">
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        <img
          src={hero.imageUrl}
          alt={hero.imageAlt}
          className="h-full w-full object-cover opacity-55"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-t from-[#09090D] via-[#111116]/85 to-[#09090D]/55"
        />
      </div>

      <div className="relative z-10 mx-auto w-full max-w-7xl px-6 pt-32 pb-16 md:px-12 md:pb-20">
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
            <span className="text-[#93C5FD]">News &amp; Dispatches</span>
          </nav>

          <h1 className="text-balance text-[34px] leading-[1.12] font-medium tracking-[-0.02em] text-white sm:text-[48px] lg:text-[64px] lg:leading-[70px]">
            {hero.headline}
          </h1>

          <p className="max-w-2xl text-pretty text-[17px] leading-[28px] text-zinc-300 sm:text-[18px]">
            {hero.subheadline}
          </p>

          <div className="flex flex-wrap items-center gap-4 pt-2">
            <a
              href={hero.ctaHref}
              className="pressable inline-flex items-center justify-center rounded-md bg-primary px-7 py-3.5 text-[14px] font-medium tracking-[0.2px] text-primary-foreground transition-colors duration-150 hover:bg-[var(--primary-hover)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-signal)]"
            >
              {hero.ctaLabel}
            </a>
            <a
              href={hero.secondaryCtaHref}
              className="pressable inline-flex items-center justify-center rounded-md border border-white/25/60 px-7 py-3.5 text-[14px] font-medium tracking-[0.2px] text-white transition-colors duration-150 hover:bg-white hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-signal)]"
            >
              {hero.secondaryCtaLabel}
            </a>
          </div>
        </motion.div>
      </div>
    </section>
  );
}

export function NewsPage() {
  return (
    <MotionConfig reducedMotion="user">
      <UnionContentProvider>
        <div className="min-h-screen bg-background text-foreground antialiased selection:bg-primary selection:text-primary-foreground">
          <LandingHeader activePage="news" />
          <main>
            <NewsHeroSection />
            <NewsFeaturedAndBulletins />
            <NewsArchiveAndAlerts />
          </main>
          <LandingFooter />
        </div>
      </UnionContentProvider>
    </MotionConfig>
  );
}
