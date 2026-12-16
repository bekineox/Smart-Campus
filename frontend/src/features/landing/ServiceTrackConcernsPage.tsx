'use client';

import React from 'react';
import Link from 'next/link';
import { motion, MotionConfig, useReducedMotion } from 'framer-motion';
import { LandingHeader } from './components/LandingHeader';
import { LandingFooter } from './components/LandingFooter';
import { TrackConcernsBoard } from './components/TrackConcernsBoard';
import { EASE_OUT } from './union-data';
import { UnionContentProvider, useUnionBlock } from './useUnionContent';

const DEFAULT_TRACK_HERO = {
  headline: 'Transparent follow-through on every concern.',
  subheadline:
    'Follow live Campus Care progress across water, electrical, ICT, and dormitory units—or sign in to check private updates on reports you submitted.',
  ctaLabel: 'Open My Submitted Reports',
  ctaHref: '/student/my-reports',
  secondaryCtaLabel: 'Report a New Issue',
  secondaryCtaHref: '/services/report-issue',
  imageUrl: '/images/union/representation-assembly.jpg',
  imageAlt: 'AMU Student Union council delegates reviewing campus concerns',
};

const DEFAULT_TRACK_BOARD_CTA = {
  subheadline: 'Need direct Student Union escalation?',
  body: 'Unresolved cases exceeding SLA thresholds are automatically flagged to the Student Welfare Committee cabinet review every Thursday.',
  ctaLabel: 'Submit a Concern',
  ctaHref: '/student/report-issue',
  secondaryCtaLabel: 'View Welfare Representatives',
  secondaryCtaHref: '/about#leadership',
};

function TrackConcernsHeroAndClosingCta() {
  const reduceMotion = useReducedMotion();
  const hero = useUnionBlock('services-track', 'hero', DEFAULT_TRACK_HERO);
  const boardCta = useUnionBlock('services-track', 'board', DEFAULT_TRACK_BOARD_CTA);

  return (
    <>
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
              <span className="text-zinc-300">Student Services</span>
              <span className="text-[#93C5FD]" aria-hidden="true">
                /
              </span>
              <span className="text-[#93C5FD]">Track Reported Concerns</span>
            </nav>

            <h1 className="text-balance text-[34px] leading-[1.12] font-medium tracking-[-0.02em] text-white sm:text-[48px] lg:text-[60px] lg:leading-[66px]">
              {hero.headline}
            </h1>

            <p className="max-w-2xl text-pretty text-[17px] leading-[28px] text-zinc-300 sm:text-[18px]">
              {hero.subheadline}
            </p>

            <div className="flex flex-wrap items-center gap-4 pt-2">
              <Link
                href={hero.ctaHref}
                className="pressable inline-flex items-center justify-center rounded-md bg-primary px-7 py-3.5 text-[14px] font-medium tracking-[0.2px] text-primary-foreground transition-colors duration-150 hover:bg-[var(--primary-hover)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-signal)]"
              >
                {hero.ctaLabel}
              </Link>
              <Link
                href={hero.secondaryCtaHref}
                className="pressable inline-flex items-center justify-center rounded-md border border-white/25/60 px-7 py-3.5 text-[14px] font-medium tracking-[0.2px] text-white transition-colors duration-150 hover:bg-white hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-signal)]"
              >
                {hero.secondaryCtaLabel}
              </Link>
            </div>
          </motion.div>
        </div>
      </section>

      <TrackConcernsBoard />

      {/* Closing Accountability CTA */}
      <section className="bg-white py-16 text-center text-foreground md:py-24">
        <div className="mx-auto flex max-w-3xl flex-col items-center gap-5 px-6 md:px-12">
          <span className="h-px w-12 bg-[var(--accent-signal)]" aria-hidden="true" />
          <h2 className="text-[28px] leading-[34px] font-medium text-foreground md:text-[40px] md:leading-[46px]">
            {boardCta.subheadline}
          </h2>
          <p className="text-[16px] leading-[26px] text-muted-foreground">
            {boardCta.body}
          </p>
          <div className="flex flex-wrap items-center justify-center gap-4 pt-2">
            <Link
              href={boardCta.ctaHref}
              className="pressable rounded-md bg-primary px-7 py-3.5 text-[14px] font-medium text-primary-foreground hover:bg-primary hover:text-primary-foreground"
            >
              {boardCta.ctaLabel}
            </Link>
            <Link
              href={boardCta.secondaryCtaHref}
              className="pressable rounded-md border border-foreground/25 px-7 py-3.5 text-[14px] font-medium text-foreground hover:bg-primary hover:text-primary-foreground"
            >
              {boardCta.secondaryCtaLabel}
            </Link>
          </div>
        </div>
      </section>
    </>
  );
}

export function ServiceTrackConcernsPage() {
  return (
    <MotionConfig reducedMotion="user">
      <UnionContentProvider>
        <div className="min-h-screen bg-background text-foreground antialiased selection:bg-primary selection:text-primary-foreground">
          <LandingHeader activePage="services-track" />
          <main>
            <TrackConcernsHeroAndClosingCta />
          </main>
          <LandingFooter />
        </div>
      </UnionContentProvider>
    </MotionConfig>
  );
}
