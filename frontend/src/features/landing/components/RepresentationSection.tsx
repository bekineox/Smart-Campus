'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { motion, useReducedMotion } from 'framer-motion';
import { ArrowUpRight, Megaphone } from 'lucide-react';
import { VIEWPORT_ONCE, cardReveal, editorialMedia, fadeUp, staggerContainer } from '@/features/landing/union-data';
import { useUnionBlock } from '@/features/landing/useUnionContent';

const DEFAULT_HOME_REPRESENTATION = {
  eyebrow: 'REPRESENTATION & ADVOCACY',
  headline: 'Your voice deserves to be heard.',
  subheadline:
    'From everyday campus challenges to ideas that shape the future, every student deserves a platform to be heard.',
  ctaLabel: 'Report an Issue',
  ctaHref: '/student/report-issue',
  imageUrl: '/images/union/representation-assembly.jpg',
  imageAlt: 'AMU Student Union council representatives speaking during an assembly',
  meta: {
    items: [
      {
        id: 'rep-1',
        title: 'Submit an issue',
        description: 'Raise academic, housing, dining, or facility concerns directly to the council.',
        href: '/student/report-issue',
        imageUrl: '/images/union/about-stand-for.jpg',
        imageAlt: 'Student representatives reviewing campus issue priorities',
      },
      {
        id: 'rep-2',
        title: 'Share feedback and suggestions',
        description: 'Propose policy improvements and campus initiatives for upcoming senate reviews.',
        href: '/register',
        imageUrl: '/images/union/activities-symposium.jpg',
        imageAlt: 'Students sharing policy ideas at an open town hall',
      },
      {
        id: 'rep-3',
        title: 'Track reported concerns',
        description: 'Follow transparent status updates from intake through university resolution.',
        href: '/services/track-concerns',
        imageUrl: '/images/union/news-library.jpg',
        imageAlt: 'University study facilities monitored by Campus Care',
      },
      {
        id: 'rep-4',
        title: 'Connect with student representatives',
        description: 'Reach your college delegates and union executive office hours.',
        href: '/login',
        imageUrl: '/images/union/about-impact.jpg',
        imageAlt: 'Elected student union delegates collaborating across campuses',
      },
    ],
  },
};

interface RepresentationSectionProps {
  openIssuesCount: number;
  resolvedIssuesCount: number;
}

const ADVOCACY_ROWS = [
  {
    title: 'Submit an issue',
    description: 'Raise academic, housing, dining, or facility concerns directly to the council.',
    href: '/student/report-issue',
    image: '/images/union/about-stand-for.jpg',
    imageAlt: 'Student representatives reviewing campus issue priorities',
  },
  {
    title: 'Share feedback and suggestions',
    description: 'Propose policy improvements and campus initiatives for upcoming senate reviews.',
    href: '/register',
    image: '/images/union/activities-symposium.jpg',
    imageAlt: 'Students sharing policy ideas at an open town hall',
  },
  {
    title: 'Track reported concerns',
    description: 'Follow transparent status updates from intake through university resolution.',
    href: '/services/track-concerns',
    image: '/images/union/news-library.jpg',
    imageAlt: 'University study facilities monitored by Campus Care',
  },
  {
    title: 'Connect with student representatives',
    description: 'Reach your college delegates and union executive office hours.',
    href: '/login',
    image: '/images/union/about-impact.jpg',
    imageAlt: 'Elected student union delegates collaborating across campuses',
  },
];

export function RepresentationSection({
  openIssuesCount,
  resolvedIssuesCount,
}: RepresentationSectionProps) {
  const reduceMotion = useReducedMotion();
  const [orientation, setOrientation] = useState<'portrait' | 'landscape'>('portrait');
  const imgRef = useRef<HTMLImageElement | null>(null);
  const repBlock = useUnionBlock('home', 'representation', DEFAULT_HOME_REPRESENTATION);

  const syncOrientation = useCallback((img: HTMLImageElement | null) => {
    if (!img || img.naturalWidth <= 0 || img.naturalHeight <= 0) return;
    setOrientation(img.naturalWidth > img.naturalHeight * 1.15 ? 'landscape' : 'portrait');
  }, []);

  useEffect(() => {
    syncOrientation(imgRef.current);
  }, [repBlock.imageUrl, syncOrientation]);
  const advocacyRows = (repBlock.meta?.items ?? DEFAULT_HOME_REPRESENTATION.meta.items).map(
    (item, idx) => ({
      title: item.title,
      description: item.description || ADVOCACY_ROWS[idx % ADVOCACY_ROWS.length].description,
      href: item.href || ADVOCACY_ROWS[idx % ADVOCACY_ROWS.length].href,
      image: item.imageUrl || ADVOCACY_ROWS[idx % ADVOCACY_ROWS.length].image,
      imageAlt: item.imageAlt || ADVOCACY_ROWS[idx % ADVOCACY_ROWS.length].imageAlt,
    })
  );

  return (
    <section
      id="representation"
      aria-labelledby="representation-heading"
      className="bg-[#F4F0E8] py-16 text-[#142438] md:py-24"
    >
      <motion.div
        initial={reduceMotion ? false : 'hidden'}
        whileInView="visible"
        viewport={VIEWPORT_ONCE}
        variants={staggerContainer}
        className="mx-auto grid max-w-7xl grid-cols-1 items-center gap-8 px-6 md:px-12 lg:grid-cols-12 lg:gap-12"
      >
        <motion.div variants={editorialMedia} className="order-2 lg:order-1 lg:col-span-5">
          <figure className="group overflow-hidden rounded-[4px] border border-[#E6E2DA] bg-[#FEFCF8] p-2.5 shadow-[0_18px_40px_-24px_rgba(20,36,56,0.22)]">
            <div
              className={
                orientation === 'landscape'
                  ? 'aspect-[4/3] w-full overflow-hidden rounded-[2px] bg-[#EAE4D8]'
                  : 'aspect-[4/5] w-full overflow-hidden rounded-[2px] bg-[#EAE4D8]'
              }
            >
              <img
                ref={imgRef}
                key={repBlock.imageUrl}
                src={repBlock.imageUrl}
                alt={repBlock.imageAlt}
                onLoad={(e) => syncOrientation(e.currentTarget)}
                className="media-zoom h-full w-full object-cover object-top"
              />
            </div>
            <figcaption className="flex items-center justify-between gap-3 px-1 pt-3 pb-0.5 text-[12px] leading-4 text-[#5A6577]">
              <span className="inline-flex items-center gap-2 font-medium text-[#142438]">
                <span className="h-1.5 w-1.5 rounded-full bg-[#B98256]" aria-hidden="true" />
                Student Council · Campus Care
              </span>
              <span className="truncate text-[11px] uppercase tracking-[0.8px] text-[#83542C]">
                Direct Advocacy
              </span>
            </figcaption>
          </figure>
        </motion.div>

        <motion.div variants={fadeUp} className="order-1 flex flex-col gap-6 lg:order-2 lg:col-span-7">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-[12px] leading-4 font-semibold uppercase tracking-[1.2px] text-[#364B41]">
              {repBlock.eyebrow}
            </span>
            <span className="rounded-[2px] border border-[#E6E2DA] bg-[#FEFCF8] px-2.5 py-1 text-[11.5px] font-medium tabular-nums text-[#364B41]">
              {resolvedIssuesCount} resolved · {openIssuesCount} active Campus Care cases
            </span>
          </div>

          <h2
            id="representation-heading"
            className="font-display text-balance text-[28px] leading-[34px] font-medium tracking-[-0.25px] text-[#142438] md:text-[40px] md:leading-[46px] md:tracking-[-0.5px]"
          >
            {repBlock.headline}
          </h2>

          <p className="text-pretty text-[18px] leading-[28px] text-[#223146]">
            {repBlock.subheadline}
          </p>

          <motion.div variants={staggerContainer} className="divide-y divide-[#E6E2DA] border-y border-[#E6E2DA]">
            {advocacyRows.map((row) => (
              <motion.div key={row.title} variants={cardReveal}>
                <Link
                  href={row.href}
                  className="group flex items-center justify-between gap-4 py-4 transition-colors duration-200 hover:bg-[#FEFCF8]/70"
                >
                  <div className="flex items-center gap-4">
                    <div className="hidden h-14 w-20 shrink-0 overflow-hidden rounded-[2px] border border-[#E6E2DA] sm:block">
                      <img
                        src={row.image}
                        alt={row.imageAlt}
                        className="media-zoom h-full w-full object-cover object-top"
                      />
                    </div>
                    <div>
                      <h3 className="text-[16px] leading-6 font-semibold text-[#142438] transition-colors group-hover:text-[#83542C]">
                        {row.title}
                      </h3>
                      <p className="text-[14px] leading-[22px] text-[#223146]">{row.description}</p>
                    </div>
                  </div>
                  <ArrowUpRight
                    className="h-5 w-5 shrink-0 text-[#83542C] transition-transform duration-200 ease-[var(--ease-out)] group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                    aria-hidden="true"
                  />
                </Link>
              </motion.div>
            ))}
          </motion.div>

          <div className="pt-1">
            <Link
              href={repBlock.ctaHref}
              className="pressable inline-flex items-center gap-2 rounded-[2px] bg-[#B98256] px-8 py-4 text-[14px] leading-5 font-medium tracking-[0.2px] text-[#142438] transition-colors duration-150 hover:bg-[#83542C] hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B98256]"
            >
              <Megaphone className="h-4 w-4" aria-hidden="true" />
              <span>{repBlock.ctaLabel}</span>
            </Link>
          </div>
        </motion.div>
      </motion.div>
    </section>
  );
}
