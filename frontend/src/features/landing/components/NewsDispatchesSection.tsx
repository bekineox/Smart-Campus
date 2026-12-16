'use client';

import { useState } from 'react';
import Link from 'next/link';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { EASE_OUT, VIEWPORT_ONCE, cardReveal, editorialMedia, fadeUp, staggerContainer, type PublicAdvisoryItem } from '@/features/landing/union-data';
import { useUnionBlock } from '@/features/landing/useUnionContent';

const DEFAULT_HOME_NEWS = {
  eyebrow: 'THE DISPATCH',
  headline: "What's happening around us.",
  ctaLabel: 'Read All Dispatches',
  ctaHref: '/news',
  imageUrl: '/images/union/news-library.jpg',
  imageAlt: 'Arba Minch University student center plaza in morning light',
  meta: {
    calloutTitle: 'Extended 24-Hour Library Access Approved for Final Examination Weeks',
    calloutDescription:
      'Following joint consultations between the Student Union Academic Committee and university leadership, main and engineering reading halls will remain open around the clock with shuttle support.',
    tag: 'Featured Announcement',
    subtitle: 'Dec 10, 2026',
    items: [
      {
        id: 'story-1',
        tag: 'Official Notice',
        subtitle: 'Dec 06, 2026',
        title: 'Call for Applications: Student Club Annual Grant Cycle',
        description:
          'Registered student societies may submit activity proposals for spring semester funding.',
        imageUrl: '/images/union/about-story.jpg',
        imageAlt: 'Student society treasurers and leaders reviewing semester grant proposals',
      },
      {
        id: 'story-2',
        tag: 'Union Update',
        subtitle: 'Nov 29, 2026',
        title: 'Campus Dining & Cafeteria Quality Review Summary Published',
        description: "Read the Welfare Committee's inspection findings and scheduled menu improvements.",
        imageUrl: '/images/union/about-courtyard.jpg',
        imageAlt: 'Students discussing campus dining improvements in the central courtyard',
      },
      {
        id: 'story-3',
        tag: 'Student Story',
        subtitle: 'Nov 18, 2026',
        title: 'Inside the AMU Makerspace: How Hydrology Students Built Low-Cost River Sensors',
        description:
          'A student-led engineering collective partners with local communities around Lake Chamo.',
        imageUrl: '/images/union/acad-engineering.jpg',
        imageAlt: 'Hydrology and engineering students building sensor prototypes in the makerspace',
      },
    ],
  },
};

interface NewsDispatchesSectionProps {
  advisories: PublicAdvisoryItem[];
}

const DEFAULT_STORIES = [
  {
    id: 'story-1',
    tag: 'Official Notice',
    tagColor: 'text-[var(--accent-signal-foreground)]',
    date: 'Dec 06, 2026',
    title: 'Call for Applications: Student Club Annual Grant Cycle',
    summary:
      'Registered student societies may submit activity proposals for spring semester funding.',
    image: '/images/union/about-story.jpg',
    imageAlt: 'Student society treasurers and leaders reviewing semester grant proposals',
  },
  {
    id: 'story-2',
    tag: 'Union Update',
    tagColor: 'text-[var(--accent-signal-foreground)]',
    date: 'Nov 29, 2026',
    title: 'Campus Dining & Cafeteria Quality Review Summary Published',
    summary:
      "Read the Welfare Committee's inspection findings and scheduled menu improvements.",
    image: '/images/union/about-courtyard.jpg',
    imageAlt: 'Students discussing campus dining improvements in the central courtyard',
  },
  {
    id: 'story-3',
    tag: 'Student Story',
    tagColor: 'text-[var(--accent-signal-foreground)]',
    date: 'Nov 18, 2026',
    title: 'Inside the AMU Makerspace: How Hydrology Students Built Low-Cost River Sensors',
    summary:
      'A student-led engineering collective partners with local communities around Lake Chamo.',
    image: '/images/union/acad-engineering.jpg',
    imageAlt: 'Hydrology and engineering students building sensor prototypes in the makerspace',
  },
];

const ADVISORY_FALLBACK_IMAGES = [
  {
    src: '/images/union/about-stand-for.jpg',
    alt: 'Student Union official campus bulletin update',
  },
  {
    src: '/images/union/about-impact.jpg',
    alt: 'University campus community announcement',
  },
  {
    src: '/images/union/activities-symposium.jpg',
    alt: 'Student assembly campus notice',
  },
];

function formatDateShort(isoDate: string): string {
  const date = new Date(isoDate);
  if (Number.isNaN(date.getTime())) return 'Recent';
  return date.toLocaleDateString('en-US', { month: 'short', day: '2-digit', year: 'numeric' });
}

export function NewsDispatchesSection({ advisories }: NewsDispatchesSectionProps) {
  const reduceMotion = useReducedMotion();
  const newsBlock = useUnionBlock('home', 'news', DEFAULT_HOME_NEWS);
  const [expandedId, setExpandedId] = useState<string | null>(null);

  const fallbackStories = (newsBlock.meta?.items ?? DEFAULT_HOME_NEWS.meta.items).map(
    (item, idx) => {
      const def = DEFAULT_STORIES[idx % DEFAULT_STORIES.length];
      return {
        id: item.id || def.id,
        tag: item.tag || def.tag,
        tagColor: idx % 2 === 1 ? 'text-[var(--accent-signal-foreground)]' : 'text-[var(--accent-signal-foreground)]',
        date: item.subtitle || def.date,
        title: item.title,
        summary: item.description || def.summary,
        image: item.imageUrl || def.image,
        imageAlt: item.imageAlt || def.imageAlt,
      };
    }
  );

  const stories =
    advisories.length > 0
      ? advisories.slice(0, 3).map((adv, index) => {
          const fallbackImg = ADVISORY_FALLBACK_IMAGES[index % ADVISORY_FALLBACK_IMAGES.length];
          return {
            id: adv.id,
            tag:
              adv.severity === 'EMERGENCY'
                ? 'Urgent Notice'
                : adv.severity === 'MAINTENANCE'
                  ? 'Campus Advisory'
                  : 'Union Update',
            tagColor: adv.severity === 'INFO' ? 'text-[var(--accent-signal-foreground)]' : 'text-[var(--accent-signal-foreground)]',
            date: formatDateShort(adv.createdAt),
            title: adv.title,
            summary: adv.message,
            image: fallbackImg.src,
            imageAlt: fallbackImg.alt,
          };
        })
      : fallbackStories;

  return (
    <section
      id="news"
      aria-labelledby="news-heading"
      className="bg-background py-16 text-foreground md:py-24"
    >
      <motion.div
        initial={reduceMotion ? false : 'hidden'}
        whileInView="visible"
        viewport={VIEWPORT_ONCE}
        variants={staggerContainer}
        className="mx-auto max-w-7xl px-6 md:px-12"
      >
        <motion.div variants={fadeUp} className="flex flex-col justify-between gap-6 border-b border-border pb-8 md:flex-row md:items-end">
          <div className="flex flex-col gap-2">
            <span className="text-[12px] leading-4 font-semibold uppercase tracking-[1.2px] text-[var(--accent-signal-foreground)]">
              {newsBlock.eyebrow}
            </span>
            <h2
              id="news-heading"
              className="text-balance text-[28px] leading-[34px] font-medium tracking-[-0.25px] text-foreground md:text-[40px] md:leading-[46px] md:tracking-[-0.5px]"
            >
              {newsBlock.headline}
            </h2>
          </div>
          <Link
            href={newsBlock.ctaHref}
            className="text-[14px] leading-5 font-medium tracking-[0.2px] text-foreground underline decoration-[#3B82F6] underline-offset-4 transition-colors duration-150 hover:text-[var(--accent-signal-foreground)]"
          >
            {newsBlock.ctaLabel}
          </Link>
        </motion.div>

        <div className="mt-12 grid grid-cols-1 gap-8 lg:grid-cols-12">
          {/* Featured Announcement (6 cols) */}
          <motion.article variants={editorialMedia} className="group flex flex-col gap-4 lg:col-span-6">
            <div className="overflow-hidden rounded-md">
              <img
                src={newsBlock.imageUrl}
                alt={newsBlock.imageAlt}
                className="media-zoom aspect-[16/9] w-full object-cover"
              />
            </div>

            <div className="flex items-center gap-4">
              <span className="text-[12px] leading-4 font-semibold uppercase tracking-[1.2px] text-[var(--accent-signal-foreground)]">
                {newsBlock.meta?.tag}
              </span>
              <span className="text-[14px] leading-[22px] tabular-nums text-muted-foreground">
                {newsBlock.meta?.subtitle}
              </span>
            </div>

            <h3 className="text-[24px] leading-[30px] font-medium tracking-[-0.2px] text-foreground md:text-[32px] md:leading-[38px] md:tracking-[-0.25px]">
              {newsBlock.meta?.calloutTitle}
            </h3>

            <p className="text-pretty text-[16px] leading-[26px] text-muted-foreground">
              {newsBlock.meta?.calloutDescription}
            </p>
            <div>
              <Link
                href="/news/extended-24-hour-library-access"
                className="text-[14px] font-medium text-foreground underline decoration-[#3B82F6] underline-offset-4 transition-colors hover:text-[var(--accent-signal-foreground)]"
              >
                Read full dispatch →
              </Link>
            </div>
          </motion.article>

          {/* Editorial Stories & Official Notices (6 cols) */}
          <motion.div variants={staggerContainer} className="flex flex-col divide-y divide-border border-t border-border lg:col-span-6 lg:border-t-0">
            {stories.map((story, idx) => {
              const isExpanded = expandedId === story.id;
              return (
                <motion.article
                  variants={cardReveal}
                  key={story.id}
                  className={`group flex flex-col gap-4 sm:flex-row sm:items-start ${
                    idx === 0 ? 'pt-4 pb-6 lg:pt-0' : idx === stories.length - 1 ? 'pt-6' : 'py-6'
                  }`}
                >
                  <div className="h-36 w-full shrink-0 overflow-hidden rounded-md border border-border sm:h-28 sm:w-32">
                    <img
                      src={story.image}
                      alt={story.imageAlt}
                      className="media-zoom h-full w-full object-cover"
                    />
                  </div>
                  <div className="flex flex-1 flex-col gap-1.5">
                    <div className="flex items-center gap-4">
                      <span
                        className={`text-[12px] leading-4 font-semibold uppercase tracking-[1.2px] ${story.tagColor}`}
                      >
                        {story.tag}
                      </span>
                      <span className="text-[14px] leading-[22px] tabular-nums text-muted-foreground">
                        {story.date}
                      </span>
                    </div>
                    <h3 className="text-[22px] leading-[28px] font-medium tracking-[-0.15px] text-foreground">
                      <button
                        type="button"
                        onClick={() => setExpandedId(isExpanded ? null : story.id)}
                        className="text-left transition-colors duration-150 hover:text-[var(--accent-signal-foreground)] cursor-pointer"
                      >
                        {story.title}
                      </button>
                    </h3>
                    <p className="text-[14px] leading-[22px] text-muted-foreground">{story.summary}</p>
                    <AnimatePresence>
                      {isExpanded && (
                        <motion.p
                          initial={reduceMotion ? { opacity: 0 } : { opacity: 0, transform: 'translateY(4px)' }}
                          animate={{ opacity: 1, transform: 'translateY(0px)' }}
                          exit={reduceMotion ? { opacity: 0 } : { opacity: 0, transform: 'translateY(-3px)' }}
                          transition={{ duration: 0.18, ease: EASE_OUT }}
                          className="mt-2 border-l-2 border-[var(--accent-signal)] pl-3 text-[13px] leading-5 text-[var(--accent-signal-foreground)]"
                        >
                          Published by AMU Student Union Council · Full guidelines and application links
                          are available inside the Student Portal.
                        </motion.p>
                      )}
                    </AnimatePresence>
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
