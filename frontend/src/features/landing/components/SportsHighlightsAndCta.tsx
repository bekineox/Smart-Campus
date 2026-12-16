'use client';

import React from 'react';
import Link from 'next/link';
import { motion, useReducedMotion } from 'framer-motion';
import { ArrowRight, Trophy } from 'lucide-react';
import { EASE_OUT, fadeUp, staggerContainer } from '../union-data';
import { useUnionBlock } from '../useUnionContent';

const SPORTS_TRACKS = [
  {
    label: 'Team Activities',
    value: 'Football, Basketball, Volleyball & Athletics',
  },
  {
    label: 'Upcoming Competitions',
    value: 'Inter-Faculty Cup & Indoor Tournaments',
  },
  {
    label: 'Participation',
    value: 'Student Sports Clubs & Outdoor Recreation',
  },
] as const;

const DEFAULT_CULTURE_SPORTS = {
  eyebrow: 'Sports & Recreation',
  headline: 'More than a game.',
  subheadline:
    'Stay active, build team spirit, and represent your faculty or campus in friendly and competitive athletics.',
  ctaLabel: 'Explore campus sports societies',
  ctaHref: '/community/clubs',
  imageUrl: '/images/union/clubs-athletics-cover.jpg',
  imageAlt: 'Students competing in campus track and football athletics',
  meta: {
    secondaryImageUrl: '/images/union/culture-basketball.jpg',
    secondaryImageAlt: 'Students playing basketball on the outdoor university court',
    items: SPORTS_TRACKS.map((t, idx) => ({
      id: `sp-${idx + 1}`,
      subtitle: t.label,
      title: t.value,
    })),
  },
};

const DEFAULT_CULTURE_HIGHLIGHTS = {
  eyebrow: 'Community Highlights',
  headline: 'Moments that bring the campus together.',
  subheadline:
    'From annual cultural festivals to creative showcases and sports finals, these events create lasting campus memories.',
  imageUrl: '/images/union/culture-highlights-main.jpg',
  imageAlt: 'Large student gathering enjoying an outdoor campus music and arts festival',
  meta: {
    calloutTitle: 'Main Quadrangle Festival',
    primaryImageCaption: 'Live music, student-run booths, and cross-faculty cultural celebration.',
    secondaryImageUrl: '/images/union/culture-highlights-side.jpg',
    secondaryImageAlt: 'Students cheering together during an inter-faculty championship final',
    tag: 'Inter-Faculty Finals',
    secondaryImageCaption: 'Standing-room energy across courts and stadium bleachers.',
  },
};

const DEFAULT_CULTURE_CTA = {
  headline: 'Bring your passion. Find your people.',
  subheadline: 'Discover clubs, activities, and communities ready to welcome your energy and ideas.',
  ctaLabel: 'Explore All Communities',
  ctaHref: '/community/clubs',
  secondaryCtaLabel: 'Start a New Organization',
  secondaryCtaHref: '/community/clubs#register-org',
};

export function SportsHighlightsAndCta() {
  const reduceMotion = useReducedMotion();
  const sportsBlock = useUnionBlock('community-culture', 'sports', DEFAULT_CULTURE_SPORTS);
  const highlightsBlock = useUnionBlock('community-culture', 'highlights', DEFAULT_CULTURE_HIGHLIGHTS);
  const ctaBlock = useUnionBlock('community-culture', 'cta', DEFAULT_CULTURE_CTA);
  const sportsTracks = (sportsBlock.meta?.items ?? DEFAULT_CULTURE_SPORTS.meta.items).map(
    (item, idx) => ({
      label: item.subtitle || SPORTS_TRACKS[idx % SPORTS_TRACKS.length].label,
      value: item.title,
    })
  );

  return (
    <>
      {/* SECTION D — SPORTS & RECREATION (PURE WHITE) */}
      <section
        id="sports-recreation"
        className="border-t border-border border-t border-border bg-card py-20 text-foreground lg:py-28"
      >
        <div className="mx-auto max-w-[1280px] px-6 lg:px-12">
          <motion.div
            variants={staggerContainer}
            initial={reduceMotion ? false : 'hidden'}
            whileInView="visible"
            viewport={{ once: true, amount: 0.2 }}
            className="mb-14 max-w-2xl"
          >
            <motion.p
              variants={fadeUp}
              className="mb-3 inline-flex items-center gap-2 text-[12px] leading-4 font-semibold uppercase tracking-[1.2px] text-[var(--accent-signal-foreground)]"
            >
              <Trophy className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{sportsBlock.eyebrow}</span>
            </motion.p>
            <motion.h2
              variants={fadeUp}
              className="mb-5 text-[32px] leading-[1.18] font-bold tracking-[-0.015em] text-foreground lg:text-[40px]"
            >
              {sportsBlock.headline}
            </motion.h2>
            <motion.p variants={fadeUp} className="text-[16px] leading-[26px] text-muted-foreground">
              {sportsBlock.subheadline}
            </motion.p>
          </motion.div>

          <div className="grid grid-cols-1 items-center gap-8 lg:grid-cols-12 lg:gap-12">
            <motion.div
              initial={reduceMotion ? false : { opacity: 0, transform: 'translateY(14px)' }}
              whileInView={{ opacity: 1, transform: 'translateY(0px)' }}
              viewport={{ once: true, amount: 0.2 }}
              transition={{ duration: 0.55, ease: EASE_OUT }}
              className="grid grid-cols-2 gap-4 lg:col-span-7"
            >
              <div className="group aspect-[4/5] w-full overflow-hidden rounded-md border border-border bg-background">
                <img
                  src={sportsBlock.imageUrl}
                  alt={sportsBlock.imageAlt}
                  className="h-full w-full object-cover transition-transform duration-500 ease-[cubic-bezier(0.23,1,0.32,1)] pointer-fine:group-hover:scale-[1.03]"
                />
              </div>
              <div className="group aspect-[4/5] w-full overflow-hidden rounded-md border border-border bg-background">
                <img
                  src={sportsBlock.meta?.secondaryImageUrl || '/images/union/culture-basketball.jpg'}
                  alt={sportsBlock.meta?.secondaryImageAlt || 'Students playing basketball on the outdoor university court'}
                  className="h-full w-full object-cover transition-transform duration-500 ease-[cubic-bezier(0.23,1,0.32,1)] pointer-fine:group-hover:scale-[1.03]"
                />
              </div>
            </motion.div>

            <motion.div
              variants={staggerContainer}
              initial={reduceMotion ? false : 'hidden'}
              whileInView="visible"
              viewport={{ once: true, amount: 0.2 }}
              className="space-y-7 lg:col-span-5"
            >
              {sportsTracks.map((track, index) => (
                <motion.div
                  key={track.label}
                  variants={fadeUp}
                  className={index < sportsTracks.length - 1 ? 'border-b border-border pb-6' : 'pb-2'}
                >
                  <span className="mb-1.5 block text-[11px] font-semibold uppercase tracking-[1px] text-[var(--accent-signal-foreground)]">
                    {track.label}
                  </span>
                  <p className="text-[17px] leading-snug font-semibold text-foreground">{track.value}</p>
                </motion.div>
              ))}

              <motion.div variants={fadeUp} className="pt-2">
                <Link
                  href={sportsBlock.ctaHref}
                  className="icon-nudge inline-flex items-center gap-2 text-[14px] font-medium text-[var(--accent-signal-foreground)] transition-colors hover:text-foreground"
                >
                  <span>{sportsBlock.ctaLabel}</span>
                  <ArrowRight className="h-4 w-4 transition-transform" aria-hidden="true" />
                </Link>
              </motion.div>
            </motion.div>
          </div>
        </div>
      </section>

      {/* SECTION E — COMMUNITY HIGHLIGHTS (WARM IVORY) */}
      <section
        id="community-highlights"
        className="border-t border-border bg-background py-20 text-foreground lg:py-28"
      >
        <div className="mx-auto max-w-[1280px] px-6 lg:px-12">
          <motion.div
            variants={staggerContainer}
            initial={reduceMotion ? false : 'hidden'}
            whileInView="visible"
            viewport={{ once: true, amount: 0.2 }}
            className="mb-14 max-w-2xl"
          >
            <motion.p
              variants={fadeUp}
              className="mb-3 text-[12px] leading-4 font-semibold uppercase tracking-[1.2px] text-[var(--accent-signal-foreground)]"
            >
              {highlightsBlock.eyebrow}
            </motion.p>
            <motion.h2
              variants={fadeUp}
              className="mb-5 text-[32px] leading-[1.18] font-bold tracking-[-0.015em] text-foreground lg:text-[40px]"
            >
              {highlightsBlock.headline}
            </motion.h2>
            <motion.p variants={fadeUp} className="text-[16px] leading-[26px] text-muted-foreground">
              {highlightsBlock.subheadline}
            </motion.p>
          </motion.div>

          <motion.div
            initial={reduceMotion ? false : { opacity: 0, transform: 'translateY(14px)' }}
            whileInView={{ opacity: 1, transform: 'translateY(0px)' }}
            viewport={{ once: true, amount: 0.15 }}
            transition={{ duration: 0.55, ease: EASE_OUT }}
            className="grid grid-cols-1 gap-6 lg:grid-cols-12"
          >
            <figure className="group relative aspect-[16/10] w-full overflow-hidden rounded-md border border-border bg-[#09090D] lg:col-span-8">
              <img
                src={highlightsBlock.imageUrl}
                alt={highlightsBlock.imageAlt}
                className="h-full w-full object-cover transition-transform duration-500 ease-[cubic-bezier(0.23,1,0.32,1)] pointer-fine:group-hover:scale-[1.03]"
              />
              <figcaption className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#09090D]/85 via-[#09090D]/35 to-transparent px-6 py-4 text-white">
                <span className="block text-[11px] font-semibold uppercase tracking-[1px] text-[var(--accent-signal)]">
                  {highlightsBlock.meta?.calloutTitle}
                </span>
                <span className="text-[14px] text-zinc-300">
                  {highlightsBlock.meta?.primaryImageCaption}
                </span>
              </figcaption>
            </figure>

            <figure className="group relative aspect-[4/5] w-full overflow-hidden rounded-md border border-border bg-[#09090D] lg:col-span-4 lg:aspect-auto lg:h-full">
              <img
                src={highlightsBlock.meta?.secondaryImageUrl || '/images/union/culture-highlights-side.jpg'}
                alt={highlightsBlock.meta?.secondaryImageAlt || 'Students cheering together during an inter-faculty championship final'}
                className="h-full w-full object-cover transition-transform duration-500 ease-[cubic-bezier(0.23,1,0.32,1)] pointer-fine:group-hover:scale-[1.03]"
              />
              <figcaption className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#09090D]/85 via-[#09090D]/35 to-transparent px-5 py-4 text-white">
                <span className="block text-[11px] font-semibold uppercase tracking-[1px] text-[var(--accent-signal)]">
                  {highlightsBlock.meta?.tag}
                </span>
                <span className="text-[14px] text-zinc-300">
                  {highlightsBlock.meta?.secondaryImageCaption}
                </span>
              </figcaption>
            </figure>
          </motion.div>
        </div>
      </section>

      {/* SECTION F — JOIN THE MOVEMENT (MIDNIGHT INK) */}
      <section id="join-movement" className="bg-[#09090D] py-24 text-center text-white lg:py-32">
        <div className="mx-auto max-w-3xl px-6 lg:px-12">
          <motion.div
            variants={staggerContainer}
            initial={reduceMotion ? false : 'hidden'}
            whileInView="visible"
            viewport={{ once: true, amount: 0.25 }}
          >
            <motion.div variants={fadeUp} className="mx-auto mb-8 h-px w-12 bg-[var(--accent-signal)]" />
            <motion.h2
              variants={fadeUp}
              className="mb-6 text-[34px] leading-[1.15] font-bold tracking-[-0.015em] text-white lg:text-[46px]"
            >
              {ctaBlock.headline}
            </motion.h2>
            <motion.p
              variants={fadeUp}
              className="mx-auto mb-10 max-w-xl text-[16px] leading-[26px] text-zinc-300"
            >
              {ctaBlock.subheadline}
            </motion.p>
            <motion.div variants={fadeUp} className="flex flex-wrap items-center justify-center gap-4">
              <Link
                href={ctaBlock.ctaHref}
                className="pressable inline-flex items-center justify-center rounded-md bg-primary px-8 py-4 text-[14px] font-medium tracking-[0.2px] text-primary-foreground transition-colors duration-150 hover:bg-[var(--primary-hover)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-signal)]"
              >
                {ctaBlock.ctaLabel}
              </Link>
              <Link
                href={ctaBlock.secondaryCtaHref}
                className="pressable inline-flex items-center justify-center rounded-md border border-white/10 bg-[#111116] px-8 py-4 text-[14px] font-medium tracking-[0.2px] text-white transition-colors duration-150 hover:border-[var(--accent-signal)] hover:text-[var(--accent-signal)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-signal)]"
              >
                {ctaBlock.secondaryCtaLabel}
              </Link>
            </motion.div>
          </motion.div>
        </div>
      </section>
    </>
  );
}
