'use client';

import React from 'react';
import Link from 'next/link';
import { motion, useReducedMotion } from 'framer-motion';
import { ArrowRight } from 'lucide-react';
import { PAST_ARCHIVE_ITEMS } from '../activities-data';
import { fadeUp, staggerContainer } from '../union-data';
import { useUnionBlock } from '../useUnionContent';

const DEFAULT_ACTIVITIES_GET_INVOLVED = {
  eyebrow: 'Participate',
  headline: "Don't just watch. Be part of it.",
  subheadline: 'Your next university experience starts here.',
  body: 'Explore opportunities, discover events and make your university journey more memorable.',
  ctaLabel: 'Explore Opportunities',
  ctaHref: '/#opportunities',
  secondaryCtaLabel: 'Explore Activities',
  secondaryCtaHref: '#discover-activities',
  meta: {
    items: [
      {
        id: 'part-1',
        title: 'Volunteer for events',
        description: 'Support hospitality, stage logistics, and campus orientation crews.',
        tag: 'accent',
      },
      {
        id: 'part-2',
        title: 'Participate in competitions',
        description: 'Enter debate rounds, hackathons, and inter-faculty tournaments.',
        tag: 'accent',
      },
      {
        id: 'part-3',
        title: 'Attend workshops',
        description: 'Build practical skills through peer-led seminars and studio clinics.',
      },
      {
        id: 'part-4',
        title: 'Help organize university activities',
        description: 'Join planning committees with the Student Union Activities Office.',
      },
    ],
  },
};

export function ActivitiesGetInvolvedAndPast() {
  const reduceMotion = useReducedMotion();
  const block = useUnionBlock('activities', 'get-involved', DEFAULT_ACTIVITIES_GET_INVOLVED);
  const participationTracks = (block.meta?.items ?? DEFAULT_ACTIVITIES_GET_INVOLVED.meta.items).map(
    (item, idx) => ({
      title: item.title,
      description: item.description || '',
      highlighted: item.tag === 'accent' || idx < 2,
    })
  );
  const previewPrimary = PAST_ARCHIVE_ITEMS[3]; // Annual Campus Welcome & Cultural Day
  const previewSecondary = PAST_ARCHIVE_ITEMS[4]; // Open Studio & Photography Exhibition

  return (
    <>
      {/* SECTION F — GET INVOLVED (MIDNIGHT INK) */}
      <section
        id="get-involved"
        aria-labelledby="get-involved-heading"
        className="bg-[#09090D] py-16 text-white md:py-24"
      >
        <div className="mx-auto grid max-w-7xl grid-cols-1 items-start gap-10 px-6 md:px-12 lg:grid-cols-12">
          <motion.div
            variants={staggerContainer}
            initial={reduceMotion ? false : 'hidden'}
            whileInView="visible"
            viewport={{ once: true, amount: 0.2 }}
            className="flex flex-col gap-4 lg:col-span-5"
          >
            <motion.span
              variants={fadeUp}
              className="text-[12px] font-semibold uppercase tracking-[1.2px] text-[var(--accent-signal)]"
            >
              {block.eyebrow}
            </motion.span>
            <motion.h2
              id="get-involved-heading"
              variants={fadeUp}
              className="text-balance text-[28px] leading-[34px] font-medium tracking-[-0.015em] text-white md:text-[40px] md:leading-[46px]"
            >
              {block.headline}
            </motion.h2>
            <motion.div variants={fadeUp} className="pt-2">
              <Link
                href={block.ctaHref}
                className="pressable inline-flex items-center justify-center rounded-md bg-primary px-7 py-3.5 text-[14px] font-medium tracking-[0.2px] text-primary-foreground transition-colors duration-150 hover:bg-[var(--primary-hover)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-signal)]"
              >
                {block.ctaLabel}
              </Link>
            </motion.div>
          </motion.div>

          <motion.div
            variants={staggerContainer}
            initial={reduceMotion ? false : 'hidden'}
            whileInView="visible"
            viewport={{ once: true, amount: 0.2 }}
            className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:col-span-7"
          >
            {participationTracks.map((track) => (
              <motion.div
                key={track.title}
                variants={fadeUp}
                className={`border-t pt-4 ${
                  track.highlighted ? 'border-[var(--accent-signal)]' : 'border-white/10'
                }`}
              >
                <h3 className="text-[20px] leading-7 font-semibold text-white">{track.title}</h3>
                <p className="mt-1.5 text-[14px] leading-[22px] text-zinc-300">
                  {track.description}
                </p>
              </motion.div>
            ))}
          </motion.div>
        </div>
      </section>

      {/* SECTION G — PAST ACTIVITIES PREVIEW (WARM IVORY) */}
      <section
        aria-labelledby="past-preview-heading"
        className="bg-background py-16 text-foreground md:py-24"
      >
        <div className="mx-auto max-w-7xl px-6 md:px-12">
          <div className="flex flex-col justify-between gap-6 border-b border-border pb-8 md:flex-row md:items-end">
            <div className="flex flex-col gap-1.5">
              <span className="text-[12px] font-semibold uppercase tracking-[1.2px] text-[var(--accent-signal-foreground)]">
                Archive
              </span>
              <h2
                id="past-preview-heading"
                className="text-[28px] leading-[34px] font-medium tracking-[-0.015em] text-foreground md:text-[40px] md:leading-[46px]"
              >
                Past activities &amp; highlights.
              </h2>
            </div>

            <Link
              href="/activities/past"
              className="pressable inline-flex items-center justify-center rounded-md border border-foreground/25 px-6 py-3 text-[14px] font-medium text-foreground transition-colors duration-150 hover:bg-primary hover:text-primary-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              Explore Past Activities
            </Link>
          </div>

          <div className="mt-10 grid grid-cols-1 gap-8 lg:grid-cols-12">
            <article className="group flex flex-col gap-3 lg:col-span-7">
              <div className="overflow-hidden rounded-md border border-border">
                <img
                  src={previewPrimary.image}
                  alt={previewPrimary.imageAlt}
                  className="aspect-[16/9] w-full object-cover transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] pointer-fine:group-hover:scale-105"
                />
              </div>
              <span className="text-[12px] font-semibold uppercase tracking-[1px] text-[var(--accent-signal-foreground)]">
                {previewPrimary.dateLabel} · Cultural Showcase
              </span>
              <h3 className="text-[24px] leading-[30px] font-medium text-foreground">
                {previewPrimary.title}
              </h3>
              <p className="text-[14px] leading-[22px] text-muted-foreground">{previewPrimary.summary}</p>
              <Link
                href="/activities/past"
                className="icon-nudge inline-flex w-fit items-center gap-1.5 text-[14px] font-medium text-foreground underline decoration-[#3B82F6] underline-offset-4 hover:text-[var(--accent-signal-foreground)]"
              >
                <span>View Highlights</span>
                <ArrowRight className="h-4 w-4 transition-transform" aria-hidden="true" />
              </Link>
            </article>

            <article className="group flex flex-col gap-3 lg:col-span-5">
              <div className="overflow-hidden rounded-md border border-border">
                <img
                  src={previewSecondary.image}
                  alt={previewSecondary.imageAlt}
                  className="aspect-[4/3] w-full object-cover transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] pointer-fine:group-hover:scale-105"
                />
              </div>
              <span className="text-[12px] font-semibold uppercase tracking-[1px] text-[var(--accent-signal-foreground)]">
                {previewSecondary.dateLabel} · Arts &amp; Creative
              </span>
              <h3 className="text-[24px] leading-[30px] font-medium text-foreground">
                {previewSecondary.title}
              </h3>
              <p className="text-[14px] leading-[22px] text-muted-foreground">{previewSecondary.summary}</p>
              <Link
                href="/activities/past"
                className="icon-nudge inline-flex w-fit items-center gap-1.5 text-[14px] font-medium text-foreground underline decoration-[#3B82F6] underline-offset-4 hover:text-[var(--accent-signal-foreground)]"
              >
                <span>View Highlights</span>
                <ArrowRight className="h-4 w-4 transition-transform" aria-hidden="true" />
              </Link>
            </article>
          </div>
        </div>
      </section>

      {/* SECTION H — FINAL CTA (MIDNIGHT INK) */}
      <section className="border-t border-white/10 bg-[#09090D] py-20 text-center text-white md:py-28">
        <motion.div
          variants={staggerContainer}
          initial={reduceMotion ? false : 'hidden'}
          whileInView="visible"
          viewport={{ once: true, amount: 0.25 }}
          className="mx-auto flex max-w-4xl flex-col items-center gap-6 px-6 md:px-12"
        >
          <motion.span variants={fadeUp} className="h-px w-12 bg-[var(--accent-signal)]" aria-hidden="true" />
          <motion.h2
            variants={fadeUp}
            className="text-balance text-[30px] leading-[1.14] font-medium tracking-[-0.02em] text-white md:text-[48px] md:leading-[54px]"
          >
            {block.subheadline}
          </motion.h2>
          <motion.p variants={fadeUp} className="max-w-xl text-pretty text-[17px] leading-[28px] text-zinc-300">
            {block.body}
          </motion.p>
          <motion.a
            variants={fadeUp}
            href={block.secondaryCtaHref}
            className="pressable inline-flex items-center justify-center rounded-md bg-primary px-10 py-4 text-[14px] font-medium tracking-[0.2px] text-primary-foreground transition-colors duration-150 hover:bg-[var(--primary-hover)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-signal)]"
          >
            {block.secondaryCtaLabel}
          </motion.a>
        </motion.div>
      </section>
    </>
  );
}
