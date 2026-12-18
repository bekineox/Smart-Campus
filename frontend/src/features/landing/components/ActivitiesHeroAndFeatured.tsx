'use client';

import React from 'react';
import Link from 'next/link';
import { motion, useReducedMotion } from 'framer-motion';
import { ArrowRight, Calendar, MapPin } from 'lucide-react';
import { CAMPUS_ACTIVITIES } from '../activities-data';
import { EASE_OUT, MOTION_DURATION, fadeUp, staggerContainer } from '../union-data';
import { mergeActivitiesWithCms, useUnionBlock, useUnionContent } from '../useUnionContent';

const DEFAULT_ACTIVITIES_HERO = {
  headline: 'Make every moment count.',
  subheadline:
    "Discover what's happening across our university. From inspiring conversations to unforgettable experiences, find your next reason to participate.",
  ctaLabel: 'Explore Events',
  ctaHref: '#discover-activities',
  secondaryCtaLabel: 'View Calendar',
  secondaryCtaHref: '#event-calendar',
  imageUrl: '/images/union/activities-hero.jpg',
  imageAlt: 'Arba Minch University students gathered at an open-air campus festival',
};

export function ActivitiesHeroAndFeatured() {
  const reduceMotion = useReducedMotion();
  const { activities: liveActivities } = useUnionContent();
  const hero = useUnionBlock('activities', 'hero', DEFAULT_ACTIVITIES_HERO);
  const all = mergeActivitiesWithCms(CAMPUS_ACTIVITIES, liveActivities);
  const featured = all.find((item) => item.featured) ?? all[0];

  return (
    <>
      {/* SECTION A — HERO */}
      <section className="relative flex min-h-[78vh] items-end overflow-hidden bg-[#142438] text-white">
        <div className="pointer-events-none absolute inset-0 overflow-hidden">
          <img
            src={hero.imageUrl}
            alt={hero.imageAlt}
            className="h-full w-full object-cover opacity-65"
          />
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-gradient-to-t from-[#142438] via-[#142438]/80 to-[#142438]/55"
          />
        </div>

        <div className="relative z-10 mx-auto w-full max-w-7xl px-6 pt-32 pb-16 md:px-12 md:pb-24">
          <motion.div
            initial={reduceMotion ? false : { opacity: 0, transform: 'translateY(14px)' }}
            animate={{ opacity: 1, transform: 'translateY(0px)' }}
            transition={{ duration: MOTION_DURATION.reveal, ease: EASE_OUT }}
            className="flex max-w-3xl flex-col gap-4"
          >
            <nav aria-label="Breadcrumb" className="flex items-center gap-2 text-[12px] font-semibold uppercase tracking-[1.2px]">
              <Link href="/" className="text-[#F4F0E8]/80 transition-colors hover:text-[#FFEDE3]">
                Home
              </Link>
              <span className="text-[#FFEDE3]" aria-hidden="true">
                /
              </span>
              <span className="text-[#FFEDE3]">Activities</span>
            </nav>

            <h1 className="text-balance text-[34px] leading-[1.12] font-medium tracking-[-0.02em] text-white sm:text-[48px] lg:text-[64px] lg:leading-[70px]">
              {hero.headline}
            </h1>

            <p className="max-w-2xl text-pretty text-[17px] leading-[28px] text-[#F4F0E8]/90 sm:text-[18px]">
              {hero.subheadline}
            </p>

            <div className="flex flex-wrap items-center gap-4 pt-2">
              <a
                href={hero.ctaHref}
                className="pressable inline-flex items-center justify-center rounded-md bg-[#B98256] px-7 py-3.5 text-[14px] font-medium tracking-[0.2px] text-[#142438] transition-colors duration-150 hover:bg-[#83542C] hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B98256]"
              >
                {hero.ctaLabel}
              </a>
              <a
                href={hero.secondaryCtaHref}
                className="pressable inline-flex items-center justify-center rounded-md border border-[#F4F0E8]/70 px-7 py-3.5 text-[14px] font-medium tracking-[0.2px] text-white transition-colors duration-150 hover:bg-white hover:text-[#142438] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B98256]"
              >
                {hero.secondaryCtaLabel}
              </a>
            </div>
          </motion.div>
        </div>
      </section>

      {/* SECTION B — FEATURED EVENT (WARM IVORY) */}
      <section className="border-b border-[#E6E2DA] bg-[#F4F0E8] py-16 text-[#142438] md:py-24">
        <div className="mx-auto grid max-w-7xl grid-cols-1 items-center gap-8 px-6 md:px-12 lg:grid-cols-12 lg:gap-12">
          <motion.div
            initial={reduceMotion ? false : { opacity: 0, transform: 'translateY(14px)' }}
            whileInView={{ opacity: 1, transform: 'translateY(0px)' }}
            viewport={{ once: true, amount: 0.2 }}
            transition={{ duration: MOTION_DURATION.reveal, ease: EASE_OUT }}
            className="lg:col-span-7"
          >
            <figure className="group overflow-hidden rounded-md border border-[#E6E2DA] bg-[#142438]">
              <img
                src={featured.image}
                alt={featured.imageAlt}
                className="aspect-[16/9] w-full object-cover transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] pointer-fine:group-hover:scale-105"
              />
            </figure>
          </motion.div>

          <motion.div
            variants={staggerContainer}
            initial={reduceMotion ? false : 'hidden'}
            whileInView="visible"
            viewport={{ once: true, amount: 0.2 }}
            className="flex flex-col gap-4 lg:col-span-5"
          >
            <motion.div variants={fadeUp} className="flex flex-wrap items-center gap-2">
              <span className="rounded-md bg-[#142438] px-2.5 py-1 text-[12px] font-semibold uppercase tracking-[1px] text-white">
                Featured
              </span>
              <span className="text-[12px] font-semibold uppercase tracking-[1px] text-[#83542C]">
                {featured.category}
              </span>
              <span className="text-[12px] font-semibold uppercase tracking-[1px] text-[#364B41]">
                · {featured.status}
              </span>
            </motion.div>

            <motion.h2
              variants={fadeUp}
              className="text-balance text-[28px] leading-[1.18] font-medium tracking-[-0.015em] text-[#142438] md:text-[40px] md:leading-[46px]"
            >
              {featured.title}
            </motion.h2>

            <motion.p variants={fadeUp} className="text-pretty text-[16px] leading-[26px] text-[#223146]">
              {featured.summary}
            </motion.p>

            <motion.div
              variants={fadeUp}
              className="flex flex-col gap-1.5 border-y border-[#E6E2DA] py-4 text-[14px] leading-[22px] text-[#223146]"
            >
              <p className="inline-flex items-center gap-2 tabular-nums">
                <Calendar className="h-4 w-4 text-[#83542C]" aria-hidden="true" />
                <span>
                  Date &amp; Time: {featured.dateLabel} · {featured.timeLabel}
                </span>
              </p>
              <p className="inline-flex items-center gap-2">
                <MapPin className="h-4 w-4 text-[#83542C]" aria-hidden="true" />
                <span>Venue: {featured.venue}</span>
              </p>
            </motion.div>

            <motion.div variants={fadeUp} className="pt-1">
              <Link
                href={`/activities/${featured.slug}`}
                className="pressable icon-nudge inline-flex items-center justify-center gap-2 rounded-md bg-[#142438] px-7 py-3.5 text-[14px] font-medium tracking-[0.2px] text-white transition-colors duration-150 hover:bg-[#B98256] hover:text-[#142438] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#142438]"
              >
                <span>Discover Event</span>
                <ArrowRight className="h-4 w-4 transition-transform" aria-hidden="true" />
              </Link>
            </motion.div>
          </motion.div>
        </div>
      </section>
    </>
  );
}
