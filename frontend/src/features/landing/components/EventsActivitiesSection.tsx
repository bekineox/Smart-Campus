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
    tagColor: 'text-[#83542C]',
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
    tagColor: 'text-[#364B41]',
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
    tagColor: 'text-[#83542C]',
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
        tagColor: idx % 2 === 1 ? 'text-[#364B41]' : 'text-[#83542C]',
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
      className="bg-white py-16 text-[#142438] md:py-24"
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
            <span className="text-[12px] leading-4 font-semibold uppercase tracking-[1.2px] text-[#83542C]">
              {eventsBlock.eyebrow}
            </span>
            <h2
              id="activities-heading"
              className="font-display text-balance text-[28px] leading-[34px] font-medium tracking-[-0.25px] text-[#142438] md:text-[40px] md:leading-[46px] md:tracking-[-0.5px]"
            >
              {eventsBlock.headline}
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-4">
            <Link
              href={eventsBlock.ctaHref}
              className="icon-nudge inline-flex items-center gap-1.5 text-[14px] font-medium text-[#142438] underline decoration-[#B98256] underline-offset-4 transition-colors hover:text-[#83542C]"
            >
              <span>{eventsBlock.ctaLabel}</span>
              <ArrowRight className="h-4 w-4 transition-transform" aria-hidden="true" />
            </Link>
            <Link
              href={eventsBlock.secondaryCtaHref}
              className="text-[14px] font-medium text-[#667085] transition-colors hover:text-[#142438]"
            >
              {eventsBlock.secondaryCtaLabel}
            </Link>
          </div>
        </motion.div>

        <div className="grid grid-cols-1 items-start gap-8 lg:grid-cols-12">
          {/* Featured Event (7 cols) */}
          <motion.article variants={editorialMedia} className="group flex flex-col gap-6 lg:col-span-7">
            <div className="overflow-hidden rounded-[2px]">
              <img
                src={eventsBlock.imageUrl}
                alt={eventsBlock.imageAlt}
                className="media-zoom aspect-[16/9] w-full object-cover"
              />
            </div>

            <div className="flex flex-wrap items-center gap-4">
              <span className="text-[12px] leading-4 font-semibold uppercase tracking-[1.2px] text-[#364B41]">
                {eventsBlock.meta?.tag}
              </span>
              <span className="text-[14px] leading-[22px] tabular-nums text-[#667085]">
                {eventsBlock.meta?.subtitle}
              </span>
            </div>

            <h3 className="font-display text-[24px] leading-[30px] font-medium tracking-[-0.2px] text-[#142438] md:text-[32px] md:leading-[38px] md:tracking-[-0.25px]">
              {eventsBlock.meta?.calloutTitle}
            </h3>

            <p className="max-w-prose text-[16px] leading-[26px] text-[#667085]">
              {eventsBlock.meta?.calloutDescription}
            </p>

            <div className="flex flex-wrap items-center gap-4">
              <button
                type="button"
                onClick={() => toggleRegister('evt-festival')}
                aria-pressed={festivalRegistered}
                className={`pressable inline-flex items-center justify-center gap-2 rounded-[2px] px-6 py-4 text-[14px] leading-5 font-medium tracking-[0.2px] transition-colors duration-150 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#142438] ${
                  festivalRegistered
                    ? 'bg-[#364B41] text-[#DEF7E8]'
                    : 'bg-[#142438] text-white hover:bg-[#B98256] hover:text-[#142438]'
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
                className="icon-nudge inline-flex items-center gap-1.5 text-[14px] font-medium text-[#142438] underline decoration-[#B98256] underline-offset-4 transition-colors hover:text-[#83542C]"
              >
                <span>Event details</span>
                <ArrowRight className="h-4 w-4 transition-transform" aria-hidden="true" />
              </Link>
            </div>
          </motion.article>

          {/* Upcoming Events List (5 cols) */}
          <motion.div variants={staggerContainer} className="flex flex-col divide-y divide-[#E6E2DA] border-t border-[#E6E2DA] lg:col-span-5">
            {upcomingEvents.map((evt) => {
              const isSaved = registeredIds.includes(evt.id);
              return (
                <motion.article
                  variants={cardReveal}
                  key={evt.id}
                  className="group flex flex-col gap-4 py-6 sm:flex-row sm:items-start"
                >
                  <div className="h-36 w-full shrink-0 overflow-hidden rounded-[2px] border border-[#E6E2DA] sm:h-28 sm:w-32">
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
                      <span className="text-[14px] leading-[22px] tabular-nums text-[#667085]">
                        {evt.meta}
                      </span>
                    </div>
                    <h3 className="text-balance text-[20px] leading-7 font-semibold tracking-[-0.1px] text-[#142438]">
                      {evt.title}
                    </h3>
                    <p className="text-[14px] leading-[22px] text-[#667085]">{evt.description}</p>
                    <button
                      type="button"
                      onClick={() => toggleRegister(evt.id)}
                      aria-pressed={isSaved}
                      className="icon-nudge-group mt-1 inline-flex w-fit items-center gap-1.5 text-[14px] font-medium tracking-[0.2px] text-[#142438] transition-colors duration-150 hover:text-[#83542C] cursor-pointer"
                    >
                      {isSaved ? (
                        <>
                          <Check className="h-4 w-4 text-[#364B41]" aria-hidden="true" />
                          <span className="text-[#364B41]">{evt.savedCta}</span>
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
