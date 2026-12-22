'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { motion, useReducedMotion } from 'framer-motion';
import { X } from 'lucide-react';
import { HeroBackdropScrim } from '@/features/landing/components/HeroBackdropScrim';
import { fadeUp, staggerContainer } from '@/features/landing/union-data';
import { useUnionBlock } from '@/features/landing/useUnionContent';
import { readUrlSearchParam, syncUrlSearchParams } from '@/features/landing/url-query-helpers';

const FEATURED_DISCIPLINES = [
  {
    id: 'cs',
    eyebrow: 'Software & Systems',
    title: 'Computer Science and Technology',
    description: 'Open-source guilds, AI study groups, and campus digital product teams.',
    image: '/images/union/acad-cs.jpg',
    alt: 'Computer science and software engineering students',
  },
  {
    id: 'eng',
    eyebrow: 'Hardware & Prototyping',
    title: 'Engineering and Robotics',
    description: 'Autonomous systems, water engineering, and sustainable infrastructure labs.',
    image: '/images/union/acad-engineering.jpg',
    alt: 'Students testing a robotics prototype in lab',
  },
] as const;

const DISCIPLINE_ROWS = [
  {
    id: 'science',
    title: 'Science and Research',
    description:
      'Undergraduate research circles, biology and chemistry symposia, and field studies.',
  },
  {
    id: 'startups',
    title: 'Entrepreneurship and Startups',
    description: 'Founder cohorts, venture clinics, and student-led social enterprises.',
  },
  {
    id: 'business',
    title: 'Business and Economics',
    description: 'Case study competitions, development economics forums, and financial literacy.',
  },
  {
    id: 'societies',
    title: 'Academic and Professional Societies',
    description: 'Faculty-affiliated chapters connecting students with alumni and industry mentors.',
  },
  {
    id: 'problem-solving',
    title: 'Innovation and Creative Problem Solving',
    description: 'Interdisciplinary design sprints addressing regional and campus challenges.',
  },
] as const;

interface AcademicHeroAndDirectoryProps {
  onOpenInitiative: (prefillTitle?: string) => void;
}

const DEFAULT_ACAD_HERO = {
  headline: "Think boldly. Create what's next.",
  subheadline:
    'Explore the communities where ideas grow, knowledge is shared and innovation becomes reality.',
  ctaLabel: 'Explore Communities',
  ctaHref: '#academic-communities',
  imageUrl: '/images/union/acad-hero.jpg',
  imageAlt: 'Ethiopian university students collaborating on software and hardware prototypes',
};

const DEFAULT_ACAD_DIRECTORY = {
  eyebrow: 'DISCIPLINES & LABS · /COMMUNITY/ACADEMIC-INNOVATION',
  headline: 'Academic & innovation communities.',
};

const ACADEMIC_TRACK_FILTERS = [
  { value: 'all', label: 'All Tracks' },
  { value: 'featured', label: 'Labs & Engineering' },
  { value: 'research', label: 'Research & Startups' },
] as const;

export function AcademicHeroAndDirectory({ onOpenInitiative }: AcademicHeroAndDirectoryProps) {
  const reduceMotion = useReducedMotion();
  const acadHero = useUnionBlock('community-academic', 'hero', DEFAULT_ACAD_HERO);
  const acadDirectory = useUnionBlock('community-academic', 'directory', DEFAULT_ACAD_DIRECTORY);
  const [filterText, setFilterText] = useState('');
  const [trackFilter, setTrackFilter] = useState<'all' | 'featured' | 'research'>('all');
  const [urlHydrated, setUrlHydrated] = useState(false);

  useEffect(() => {
    const q = readUrlSearchParam('q');
    const track = readUrlSearchParam('track');
    if (q) setFilterText(q);
    if (track === 'featured' || track === 'research') setTrackFilter(track);
    setUrlHydrated(true);
  }, []);

  useEffect(() => {
    if (!urlHydrated) return;
    syncUrlSearchParams({
      q: filterText.trim() || null,
      track: trackFilter,
    });
  }, [urlHydrated, filterText, trackFilter]);

  const q = filterText.trim().toLowerCase();

  const visibleFeatured = useMemo(
    () =>
      trackFilter === 'research'
        ? []
        : FEATURED_DISCIPLINES.filter(
            (item) =>
              !q ||
              item.title.toLowerCase().includes(q) ||
              item.description.toLowerCase().includes(q) ||
              item.eyebrow.toLowerCase().includes(q)
          ),
    [q, trackFilter]
  );

  const visibleRows = useMemo(
    () =>
      trackFilter === 'featured'
        ? []
        : DISCIPLINE_ROWS.filter(
            (item) =>
              !q ||
              item.title.toLowerCase().includes(q) ||
              item.description.toLowerCase().includes(q)
          ),
    [q, trackFilter]
  );

  const totalVisible = visibleFeatured.length + visibleRows.length;

  return (
    <>
      {/* A. Hero Section */}
      <section
        aria-labelledby="acad-hero-heading"
        className="relative flex min-h-[80vh] items-end overflow-hidden bg-[#142438] text-white"
      >
        <img
          src={acadHero.imageUrl}
          alt={acadHero.imageAlt}
          loading="eager"
          decoding="async"
          fetchPriority="high"
          className="absolute inset-0 h-full w-full object-cover opacity-100 saturate-[1.05] contrast-[1.03]"
        />
        <HeroBackdropScrim bottomStrength="deep" />

        <div className="relative z-10 mx-auto w-full max-w-7xl px-6 pt-32 pb-16 md:px-12 md:pb-24">
          <motion.div
            initial={reduceMotion ? false : 'hidden'}
            animate="visible"
            variants={staggerContainer}
            className="flex max-w-3xl flex-col gap-4"
          >
            <motion.nav
              aria-label="Breadcrumb"
              variants={fadeUp}
              className="flex flex-wrap items-center gap-2"
            >
              <Link
                href="/"
                className="text-[12px] leading-4 font-semibold uppercase tracking-[1.2px] text-[#F4F0E8]/80 transition-colors hover:text-[#FFEDE3]"
              >
                Home
              </Link>
              <span className="text-[12px] leading-4 font-semibold text-[#FFEDE3]" aria-hidden="true">
                /
              </span>
              <Link
                href="/#community"
                className="text-[12px] leading-4 font-semibold uppercase tracking-[1.2px] text-[#F4F0E8]/80 transition-colors hover:text-[#FFEDE3]"
              >
                Community
              </Link>
              <span className="text-[12px] leading-4 font-semibold text-[#FFEDE3]" aria-hidden="true">
                /
              </span>
              <span className="text-[12px] leading-4 font-semibold uppercase tracking-[1.2px] text-[#FFEDE3]">
                Academic &amp; Innovation
              </span>
            </motion.nav>

            <motion.h1
              id="acad-hero-heading"
              variants={fadeUp}
              className="text-balance text-[36px] leading-[1.12] font-medium tracking-[-0.02em] text-white sm:text-[48px] md:text-[64px] md:leading-[70px] md:tracking-[-1px]"
            >
              {acadHero.headline}
            </motion.h1>

            <motion.p
              variants={fadeUp}
              className="max-w-2xl text-pretty text-[18px] leading-[28px] text-[#F4F0E8]"
            >
              {acadHero.subheadline}
            </motion.p>

            <motion.div variants={fadeUp} className="flex flex-wrap items-center gap-4 pt-2">
              <a
                href={acadHero.ctaHref}
                className="pressable inline-flex items-center justify-center rounded-md bg-[#B98256] px-8 py-4 text-[14px] leading-5 font-medium tracking-[0.2px] text-[#142438] transition-colors duration-150 hover:bg-[#83542C] hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B98256]"
              >
                {acadHero.ctaLabel}
              </a>
              <button
                type="button"
                onClick={() => onOpenInitiative()}
                className="pressable inline-flex items-center justify-center rounded-md border border-[#F4F0E8] px-8 py-4 text-[14px] leading-5 font-medium tracking-[0.2px] text-white transition-colors duration-150 hover:bg-white hover:text-[#142438] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F4F0E8]"
              >
                Start an Initiative
              </button>
            </motion.div>
          </motion.div>
        </div>
      </section>

      {/* B. Explore Academic Communities (Warm Ivory Image-Led Asymmetric Directory) */}
      <section
        id="academic-communities"
        aria-labelledby="acad-directory-heading"
        className="bg-[#F4F0E8] py-16 text-[#142438] md:py-24"
      >
        <motion.div
          initial={reduceMotion ? false : 'hidden'}
          whileInView="visible"
          viewport={{ once: true, amount: 0.12 }}
          variants={fadeUp}
          className="mx-auto max-w-7xl px-6 md:px-12"
        >
          <div className="flex flex-col justify-between gap-6 border-b border-[#E6E2DA] pb-8 md:flex-row md:items-end">
            <div className="flex max-w-2xl flex-col gap-2">
              <span className="text-[12px] leading-4 font-semibold uppercase tracking-[1.2px] text-[#83542C]">
                {acadDirectory.eyebrow}
              </span>
              <h2
                id="acad-directory-heading"
                className="text-balance text-[28px] leading-[34px] font-medium tracking-[-0.25px] text-[#142438] md:text-[40px] md:leading-[46px] md:tracking-[-0.5px]"
              >
                {acadDirectory.headline}
              </h2>
            </div>

            <div className="relative w-full md:w-72">
              <label htmlFor="acad-filter-input" className="sr-only">
                Filter academic communities
              </label>
              <input
                id="acad-filter-input"
                type="search"
                value={filterText}
                onChange={(e) => setFilterText(e.target.value)}
                placeholder="Filter disciplines or labs..."
                className="w-full rounded-md border border-[#E6E2DA] bg-white px-4 py-2.5 pr-9 text-[14px] text-[#142438] placeholder:text-[#667085] focus:border-[#B98256] focus:outline-none"
              />
              {filterText && (
                <button
                  type="button"
                  onClick={() => setFilterText('')}
                  aria-label="Clear filter"
                  className="absolute right-2 top-1/2 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-md text-[#667085] hover:text-[#142438] cursor-pointer"
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                </button>
              )}
            </div>
          </div>

          <div
            className="flex flex-wrap items-center gap-2 border-b border-[#E6E2DA] py-4"
            role="group"
            aria-label="Academic track filters"
          >
            {ACADEMIC_TRACK_FILTERS.map((track) => {
              const active = trackFilter === track.value;
              return (
                <button
                  key={track.value}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setTrackFilter(track.value)}
                  className={`pressable cursor-pointer rounded-md px-3.5 py-1.5 text-[12px] font-semibold uppercase tracking-[0.6px] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B98256] ${
                    active
                      ? 'bg-[#142438] text-white'
                      : 'border border-[#E6E2DA] bg-white text-[#142438] hover:border-[#B98256]'
                  }`}
                >
                  {track.label}
                </button>
              );
            })}
          </div>

          {totalVisible === 0 ? (
            <div
              role="status"
              className="mt-10 rounded-md border border-[#E6E2DA] bg-white p-10 text-center"
            >
              <p className="text-[16px] font-semibold text-[#142438]">
                No matching disciplines or labs found
              </p>
              <p className="mt-1 text-[14px] text-[#667085]">
                Clear your search filter to view all AMU Academic &amp; Innovation circles.
              </p>
              <button
                type="button"
                onClick={() => {
                  setFilterText('');
                  setTrackFilter('all');
                }}
                className="pressable mt-4 rounded-md bg-[#142438] px-5 py-2 text-[13px] font-medium text-white hover:bg-[#83542C] cursor-pointer"
              >
                Reset Filter
              </button>
            </div>
          ) : (
            <>
              {/* Asymmetric Image-Led Showcase (Top 2 Featured Disciplines) */}
              {visibleFeatured.length > 0 && (
                <div className="mt-12 grid grid-cols-1 gap-6 lg:grid-cols-12">
                  {visibleFeatured.map((card) => (
                    <button
                      key={card.id}
                      type="button"
                      onClick={() => onOpenInitiative(card.title)}
                      className="group relative flex min-h-[360px] flex-col justify-end overflow-hidden rounded-md bg-[#142438] p-8 text-left text-white lg:col-span-6 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B98256]"
                    >
                      <img
                        src={card.image}
                        alt={card.alt}
                        loading="lazy"
                        decoding="async"
                        className="absolute inset-0 h-full w-full object-cover transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-105"
                      />
                      <div
                        aria-hidden="true"
                        className="absolute inset-0 bg-gradient-to-t from-[#142438] via-[#142438]/70 to-transparent"
                      />
                      <div className="relative z-10 flex flex-col gap-1.5">
                        <span className="text-[12px] leading-4 font-semibold uppercase tracking-[1.2px] text-[#FFEDE3]">
                          {card.eyebrow}
                        </span>
                        <h3 className="text-[24px] leading-[30px] font-medium tracking-[-0.2px] text-white md:text-[32px] md:leading-[38px] md:tracking-[-0.25px]">
                          {card.title}
                        </h3>
                        <p className="text-[14px] leading-[22px] text-[#F4F0E8]">
                          {card.description}
                        </p>
                      </div>
                    </button>
                  ))}
                </div>
              )}

              {/* Remaining 5 Structured Editorial Rows */}
              {visibleRows.length > 0 && (
                <div className="mt-8 divide-y divide-[#E6E2DA] rounded-md border-y border-[#E6E2DA] bg-white px-6">
                  {visibleRows.map((row) => (
                    <div
                      key={row.id}
                      className="grid grid-cols-1 items-center gap-4 py-6 md:grid-cols-12"
                    >
                      <h3 className="text-[20px] leading-7 font-semibold tracking-[-0.1px] text-[#142438] md:col-span-4">
                        {row.title}
                      </h3>
                      <p className="text-[14px] leading-[22px] text-[#667085] md:col-span-6">
                        {row.description}
                      </p>
                      <div className="md:col-span-2 md:text-right">
                        <button
                          type="button"
                          onClick={() => onOpenInitiative(row.title)}
                          className="text-[14px] font-medium tracking-[0.2px] text-[#83542C] hover:underline cursor-pointer"
                        >
                          Join Circle
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </>
          )}
        </motion.div>
      </section>
    </>
  );
}
