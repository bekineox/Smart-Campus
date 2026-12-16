'use client';

import { useState } from 'react';
import Link from 'next/link';
import { motion, useReducedMotion } from 'framer-motion';
import { ArrowRight, Check } from 'lucide-react';
import { VIEWPORT_ONCE, cardReveal, editorialMedia, fadeUp, staggerContainer } from '@/features/landing/union-data';
import { useUnionBlock } from '@/features/landing/useUnionContent';

const DEFAULT_HOME_EVENTS = {
  eyebrow: 'EVENTS & ACTIVITIES',
  headline: 'Life beyond the classroom.',
  ctaLabel: 'All Activities & Calendar',
  ctaHref: '/activities',
  secondaryCtaLabel: 'Past Highlights',
  secondaryCtaHref: '/activities/past',
  imageUrl: '/images/union/event-festival.jpg',
  imageAlt: 'Evening student symposium and cultural gathering at the campus amphitheater',
  meta: {
    calloutTitle: 'Nech Sar Student Culture & Ideas Festival',
    calloutDescription:
      'An evening of student-led talks, acoustic performances, and cross-faculty exhibitions celebrating creativity across all AMU campuses.',
    tag: 'Featured · Cultural & Innovation',
    subtitle: 'Nov 14 · Main Campus Amphitheater',
    items: [
      {
        id: 'evt-assembly',
        tag: 'Leadership',
        subtitle: 'Nov 20 · Senate Hall',
        title: 'Annual Student Assembly & Town Hall',
        description: 'Open floor with executive delegates on semester priorities and campus welfare.',
        imageUrl: '/images/union/activities-symposium.jpg',
        imageAlt: 'Student leaders speaking at the Annual Student Assembly in Senate Hall',
      },
      {
        id: 'evt-hackathon',
        tag: 'Technology',
        subtitle: 'Nov 28 · Engineering Block',
        title: 'Water & Climate Hackathon',
        description: '48-hour interdisciplinary build sprint focused on Rift Valley sustainability.',
        imageUrl: '/images/union/activities-workshop.jpg',
        imageAlt: 'Engineering and computing teams collaborating during the campus hackathon',
      },
      {
        id: 'evt-athletics',
        tag: 'Sports',
        subtitle: 'Dec 05 · Main Stadium',
        title: 'Inter-College Athletics Cup',
        description: 'Track, football, and volleyball finals uniting all six university campuses.',
        imageUrl: '/images/union/activities-athletics.jpg',
        imageAlt: 'AMU student athletes competing at the Main Stadium track',
      },
    ],
  },
};

const UPCOMING_LIST = [
  {
    id: 'evt-assembly',
    tag: 'Leadership',
    tagColor: 'text-[var(--accent-signal-foreground)]',
    meta: 'Nov 20 · Senate Hall',
    title: 'Annual Student Assembly & Town Hall',
    description:
      'Open floor with executive delegates on semester priorities and campus welfare.',
    image: '/images/union/activities-symposium.jpg',
    imageAlt: 'Student leaders speaking at the Annual Student Assembly in Senate Hall',
    cta: 'Reserve Seat',
    savedCta: 'Seat Reserved',
  },
  {
    id: 'evt-hackathon',
    tag: 'Technology',
    tagColor: 'text-[var(--accent-signal-foreground)]',
    meta: 'Nov 28 · Engineering Block',
    title: 'Water & Climate Hackathon',
    description:
      '48-hour interdisciplinary build sprint focused on Rift Valley sustainability.',
    image: '/images/union/activities-workshop.jpg',
    imageAlt: 'Engineering and computing teams collaborating during the campus hackathon',
    cta: 'Register Team',
    savedCta: 'Team Registered',
  },
  {
    id: 'evt-athletics',
    tag: 'Sports',
    tagColor: 'text-[var(--accent-signal-foreground)]',
    meta: 'Dec 05 · Main Stadium',
    title: 'Inter-College Athletics Cup',
    description:
      'Track, football, and volleyball finals uniting all six university campuses.',
    image: '/images/union/activities-athletics.jpg',
    imageAlt: 'AMU student athletes competing at the Main Stadium track',
    cta: 'View Schedule',
    savedCta: 'Schedule Saved',
  },
] as const;

export function EventsActivitiesSection() {
  const reduceMotion = useReducedMotion();
  const eventsBlock = useUnionBlock('home', 'events', DEFAULT_HOME_EVENTS);
  const [registeredIds, setRegisteredIds] = useState<string[]>([]);

  const upcomingEvents = (eventsBlock.meta?.items ?? DEFAULT_HOME_EVENTS.meta.items).map(
    (item, idx) => {
      const def = UPCOMING_LIST[idx % UPCOMING_LIST.length];
      return {
        id: item.id || def.id,
        tag: item.tag || def.tag,
        tagColor: idx % 2 === 1 ? 'text-[var(--accent-signal-foreground)]' : 'text-[var(--accent-signal-foreground)]',
        meta: item.subtitle || def.meta,
        title: item.title,
        description: item.description || def.description,
        image: item.imageUrl || def.image,
        imageAlt: item.imageAlt || def.imageAlt,
        cta: def.cta,
        savedCta: def.savedCta,
      };
    }
  );

  const toggleRegister = (id: string) => {
    setRegisteredIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const festivalRegistered = registeredIds.includes('evt-festival');

  return (
    <section
      id="activities"
      aria-labelledby="activities-heading"
      className="border-t border-border bg-card py-16 text-foreground md:py-24"
    >
      <motion.div
        initial={reduceMotion ? false : 'hidden'}
        whileInView="visible"
        viewport={VIEWPORT_ONCE}
        variants={staggerContainer}
        className="mx-auto max-w-7xl px-6 md:px-12"
      >
        <motion.div variants={fadeUp} className="mb-12 flex flex-col justify-between gap-6 md:flex-row md:items-end">
          <div className="flex max-w-2xl flex-col gap-2">
            <span className="text-[12px] leading-4 font-semibold uppercase tracking-[1.2px] text-[var(--accent-signal-foreground)]">
              {eventsBlock.eyebrow}
            </span>
            <h2
              id="activities-heading"
              className="text-balance text-[28px] leading-[34px] font-medium tracking-[-0.25px] text-foreground md:text-[40px] md:leading-[46px] md:tracking-[-0.5px]"
            >
              {eventsBlock.headline}
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-4">
            <Link
              href={eventsBlock.ctaHref}
              className="icon-nudge inline-flex items-center gap-1.5 text-[14px] font-medium text-foreground underline decoration-[#3B82F6] underline-offset-4 transition-colors hover:text-[var(--accent-signal-foreground)]"
            >
              <span>{eventsBlock.ctaLabel}</span>
              <ArrowRight className="h-4 w-4 transition-transform" aria-hidden="true" />
            </Link>
            <Link
              href={eventsBlock.secondaryCtaHref}
              className="text-[14px] font-medium text-muted-foreground transition-colors hover:text-foreground"
            >
              {eventsBlock.secondaryCtaLabel}
            </Link>
          </div>
        </motion.div>

        <div className="grid grid-cols-1 items-start gap-8 lg:grid-cols-12">
          {/* Featured Event (7 cols) */}
          <motion.article variants={editorialMedia} className="group flex flex-col gap-6 lg:col-span-7">
            <div className="overflow-hidden rounded-md">
              <img
                src={eventsBlock.imageUrl}
                alt={eventsBlock.imageAlt}
                className="media-zoom aspect-[16/9] w-full object-cover"
              />
            </div>

            <div className="flex flex-wrap items-center gap-4">
              <span className="text-[12px] leading-4 font-semibold uppercase tracking-[1.2px] text-[var(--accent-signal-foreground)]">
                {eventsBlock.meta?.tag}
              </span>
              <span className="text-[14px] leading-[22px] tabular-nums text-muted-foreground">
                {eventsBlock.meta?.subtitle}
              </span>
            </div>

            <h3 className="text-[24px] leading-[30px] font-medium tracking-[-0.2px] text-foreground md:text-[32px] md:leading-[38px] md:tracking-[-0.25px]">
              {eventsBlock.meta?.calloutTitle}
            </h3>

            <p className="max-w-prose text-[16px] leading-[26px] text-muted-foreground">
              {eventsBlock.meta?.calloutDescription}
            </p>

            <div className="flex flex-wrap items-center gap-4">
              <button
                type="button"
                onClick={() => toggleRegister('evt-festival')}
                aria-pressed={festivalRegistered}
                className={`pressable inline-flex items-center justify-center gap-2 rounded-md px-6 py-4 text-[14px] leading-5 font-medium tracking-[0.2px] transition-colors duration-150 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
                  festivalRegistered
                    ? 'bg-[#3B82F6] text-white'
                    : 'bg-[#09090D] text-white hover:bg-primary hover:text-primary-foreground'
                }`}
              >
                {festivalRegistered ? (
                  <>
                    <Check className="h-4 w-4" aria-hidden="true" />
                    <span>Registered for Festival</span>
                  </>
                ) : (
                  <span>Register for Festival</span>
                )}
              </button>
              <Link
                href="/activities/nech-sar-culture-ideas-festival"
                className="icon-nudge inline-flex items-center gap-1.5 text-[14px] font-medium text-foreground underline decoration-[#3B82F6] underline-offset-4 transition-colors hover:text-[var(--accent-signal-foreground)]"
              >
                <span>Event details</span>
                <ArrowRight className="h-4 w-4 transition-transform" aria-hidden="true" />
              </Link>
            </div>
          </motion.article>

          {/* Upcoming Events List (5 cols) */}
          <motion.div variants={staggerContainer} className="flex flex-col divide-y divide-border border-t border-border lg:col-span-5">
            {upcomingEvents.map((evt) => {
              const isSaved = registeredIds.includes(evt.id);
              return (
                <motion.article
                  variants={cardReveal}
                  key={evt.id}
                  className="group flex flex-col gap-4 py-6 sm:flex-row sm:items-start"
                >
                  <div className="h-36 w-full shrink-0 overflow-hidden rounded-md border border-border sm:h-28 sm:w-32">
                    <img
                      src={evt.image}
                      alt={evt.imageAlt}
                      className="media-zoom h-full w-full object-cover"
                    />
                  </div>
                  <div className="flex flex-1 flex-col gap-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className={`text-[12px] leading-4 font-semibold uppercase tracking-[1.2px] ${evt.tagColor}`}
                      >
                        {evt.tag}
                      </span>
                      <span className="text-[14px] leading-[22px] tabular-nums text-muted-foreground">
                        {evt.meta}
                      </span>
                    </div>
                    <h3 className="text-balance text-[20px] leading-7 font-semibold tracking-[-0.1px] text-foreground">
                      {evt.title}
                    </h3>
                    <p className="text-[14px] leading-[22px] text-muted-foreground">{evt.description}</p>
                    <button
                      type="button"
                      onClick={() => toggleRegister(evt.id)}
                      aria-pressed={isSaved}
                      className="icon-nudge-group mt-1 inline-flex w-fit items-center gap-1.5 text-[14px] font-medium tracking-[0.2px] text-foreground transition-colors duration-150 hover:text-[var(--accent-signal-foreground)] cursor-pointer"
                    >
                      {isSaved ? (
                        <>
                          <Check className="h-4 w-4 text-[var(--accent-signal-foreground)]" aria-hidden="true" />
                          <span className="text-[var(--accent-signal-foreground)]">{evt.savedCta}</span>
                        </>
                      ) : (
                        <>
                          <span>{evt.cta}</span>
                          <ArrowRight className="icon-nudge h-4 w-4" aria-hidden="true" />
                        </>
                      )}
                    </button>
                  </div>
                </motion.article>
              );
            })}
          </motion.div>
        </div>
      </motion.div>
    </section>
  );
}
