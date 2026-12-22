'use client';

import React, { useRef, useState } from 'react';
import Link from 'next/link';
import { motion, useReducedMotion } from 'framer-motion';
import { ChevronDown, Palette, Sparkles } from 'lucide-react';
import { EASE_OUT, MOTION_DURATION, fadeUp, staggerContainer } from '../union-data';
import { useUnionBlock } from '../useUnionContent';
import { HeroBackdropScrim } from './HeroBackdropScrim';
import { getNextTabIndex } from '../url-query-helpers';

interface CulturalFocusItem {
  id: string;
  title: string;
  schedule: string;
  venue: string;
  summary: string;
}

const CULTURAL_FOCUS_ITEMS: readonly CulturalFocusItem[] = [
  {
    id: 'heritage',
    title: 'Cultural associations & heritage groups',
    schedule: 'Thursdays · 17:00',
    venue: 'Student Union Cultural Hall',
    summary:
      'Student-led regional heritage associations hosting storytelling evenings, culinary tastings, and annual campus heritage showcases.',
  },
  {
    id: 'dance-music',
    title: 'Traditional dance & music communities',
    schedule: 'Tue & Fri · 16:30',
    venue: 'Amphitheatre Rehearsal Room',
    summary:
      'Collaborative ensembles practicing traditional instrumentation, choreography, and ceremonial performances for university-wide festivals.',
  },
  {
    id: 'language-circles',
    title: 'Performing arts & language circles',
    schedule: 'Wednesdays · 18:00',
    venue: 'Humanities Courtyard Pavilion',
    summary:
      'Open-mic poetry, multilingual conversation cafés, and dramatic readings welcoming beginners and seasoned performers alike.',
  },
] as const;

interface CreativeDiscipline {
  id: string;
  name: string;
  highlighted?: boolean;
  leadGroup: string;
  cadence: string;
  description: string;
}

const CREATIVE_DISCIPLINES: readonly CreativeDiscipline[] = [
  {
    id: 'photography',
    name: 'Photography',
    highlighted: true,
    leadGroup: 'AMU Lens Collective',
    cadence: 'Weekend photo walks & studio critiques',
    description: 'Documentary campus storytelling, portrait lighting workshops, and semester gallery exhibitions.',
  },
  {
    id: 'music',
    name: 'Music',
    highlighted: true,
    leadGroup: 'Campus Acoustic & Choir Guild',
    cadence: 'Open jam sessions every Wednesday',
    description: 'Vocal ensembles, acoustic bands, and sound-engineering mentorship inside the Student Center studio.',
  },
  {
    id: 'theatre',
    name: 'Theatre & drama',
    highlighted: true,
    leadGroup: 'Arba Minch Stage Society',
    cadence: 'Twice-weekly script & stage rehearsals',
    description: 'Original student plays, classic adaptations, stagecraft, and annual Main Hall drama nights.',
  },
  {
    id: 'visual-arts',
    name: 'Visual arts',
    leadGroup: 'Canvas & Mural Atelier',
    cadence: 'Open studio hours every Friday',
    description: 'Painting, illustration, printmaking, and collaborative campus mural projects.',
  },
  {
    id: 'design',
    name: 'Design',
    leadGroup: 'Union Editorial & Media Lab',
    cadence: 'Design sprints every Thursday',
    description: 'Poster typography, motion graphics, and visual identity support for student-led initiatives.',
  },
  {
    id: 'literature',
    name: 'Writing & literature',
    leadGroup: 'Ink & Voice Literary Circle',
    cadence: 'Bi-weekly reading salons',
    description: 'Short fiction, essays, spoken-word nights, and contributions to the annual Student Union anthology.',
  },
] as const;

const DEFAULT_CULTURE_HERO = {
  headline: 'Celebrate culture. Express yourself. Play together.',
  subheadline:
    'A vibrant community where creativity, culture, talent and teamwork bring students together.',
  ctaLabel: 'Explore Communities',
  ctaHref: '#cultural-communities',
  secondaryCtaLabel: 'Discover Activities',
  secondaryCtaHref: '#sports-recreation',
  imageUrl: '/images/union/culture-hero.jpg',
  imageAlt:
    'Students performing and celebrating culture on the Arba Minch University campus stage',
};

const DEFAULT_CULTURAL_SECTION = {
  eyebrow: 'Cultural Communities · /community/culture-arts-sports',
  headline: 'Culture connects us.',
  subheadline:
    'Celebrate diverse heritages, share traditions, and experience music, dance, and language on campus.',
  imageUrl: '/images/union/clubs-cultural-cover.jpg',
  imageAlt: 'Students celebrating traditional Ethiopian heritage and music at the AMU cultural festival',
  meta: {
    calloutTitle: 'Campus Heritage Showcase',
    primaryImageCaption: 'Annual Cultural Week uniting student associations across all faculties.',
    items: CULTURAL_FOCUS_ITEMS.map((item) => ({
      id: item.id,
      title: item.title,
      subtitle: item.schedule,
      tag: item.venue,
      description: item.summary,
    })),
  },
};

const DEFAULT_ARTS_SECTION = {
  eyebrow: 'Arts & Creative Communities',
  headline: 'Creativity has a place here.',
  subheadline:
    'Whether behind a lens, on stage, or with a sketchbook, there is a space for your creative expression.',
  imageUrl: '/images/union/clubs-arts-cover.jpg',
  imageAlt: 'Students collaborating on creative photography, music, and stage arts projects',
  meta: {
    items: CREATIVE_DISCIPLINES.map((d) => ({
      id: d.id,
      title: d.name,
      tag: d.leadGroup,
      subtitle: d.cadence,
      description: d.description,
    })),
  },
};

export function CultureAndArtsSections() {
  const reduceMotion = useReducedMotion();
  const cultureHero = useUnionBlock('community-culture', 'hero', DEFAULT_CULTURE_HERO);
  const culturalBlock = useUnionBlock('community-culture', 'cultural', DEFAULT_CULTURAL_SECTION);
  const artsBlock = useUnionBlock('community-culture', 'arts', DEFAULT_ARTS_SECTION);
  const [selectedCulturalId, setSelectedCulturalId] = useState<string>('heritage');
  const [selectedDisciplineId, setSelectedDisciplineId] = useState<string>('photography');
  const disciplineTabRefs = useRef<Array<HTMLButtonElement | null>>([]);

  const culturalFocusItems = (culturalBlock.meta?.items ?? DEFAULT_CULTURAL_SECTION.meta.items).map(
    (item, idx) => {
      const def = CULTURAL_FOCUS_ITEMS[idx % CULTURAL_FOCUS_ITEMS.length];
      return {
        id: item.id || def.id,
        title: item.title,
        schedule: item.subtitle || def.schedule,
        venue: item.tag || def.venue,
        summary: item.description || def.summary,
      };
    }
  );

  const creativeDisciplines = (artsBlock.meta?.items ?? DEFAULT_ARTS_SECTION.meta.items).map(
    (item, idx) => {
      const def = CREATIVE_DISCIPLINES[idx % CREATIVE_DISCIPLINES.length];
      return {
        id: item.id || def.id,
        name: item.title,
        highlighted: def.highlighted,
        leadGroup: item.tag || def.leadGroup,
        cadence: item.subtitle || def.cadence,
        description: item.description || def.description,
      };
    }
  );

  const activeDiscipline =
    creativeDisciplines.find((item) => item.id === selectedDisciplineId) ?? creativeDisciplines[0];

  return (
    <>
      {/* SECTION A — HERO */}
      <section
        id="culture-hero"
        className="relative flex min-h-[75vh] items-end overflow-hidden bg-[#142438] text-white"
      >
        <div className="pointer-events-none absolute inset-0 overflow-hidden">
          <img
            src={cultureHero.imageUrl}
            alt={cultureHero.imageAlt}
            loading="eager"
            decoding="async"
            fetchPriority="high"
            className="h-full w-full object-cover saturate-[1.05] contrast-[1.03]"
          />
          <HeroBackdropScrim bottomStrength="deep" />
        </div>

        <div className="relative z-10 mx-auto w-full max-w-7xl px-6 pt-32 pb-16 md:px-12 md:pb-24">
          <motion.div
            initial={reduceMotion ? false : { opacity: 0, transform: 'translateY(14px)' }}
            animate={{ opacity: 1, transform: 'translateY(0px)' }}
            transition={{ duration: MOTION_DURATION.reveal, ease: EASE_OUT }}
            className="flex max-w-3xl flex-col gap-4"
          >
            <nav
              aria-label="Breadcrumb"
              className="flex flex-wrap items-center gap-2 text-[12px] font-semibold uppercase tracking-[1.2px]"
            >
              <Link href="/" className="text-[#F4F0E8]/80 transition-colors hover:text-[#FFEDE3]">
                Home
              </Link>
              <span className="text-[#FFEDE3]" aria-hidden="true">
                /
              </span>
              <Link href="/#community" className="text-[#F4F0E8]/80 transition-colors hover:text-[#FFEDE3]">
                Community
              </Link>
              <span className="text-[#FFEDE3]" aria-hidden="true">
                /
              </span>
              <span className="text-[#FFEDE3]">Culture, Arts &amp; Sports</span>
            </nav>

            <h1 className="text-balance text-[36px] leading-[1.12] font-medium tracking-[-0.02em] text-white sm:text-[48px] lg:text-[62px] lg:leading-[68px]">
              {cultureHero.headline}
            </h1>

            <p className="max-w-2xl text-pretty text-[17px] leading-[28px] text-[#F4F0E8]/90 sm:text-[18px]">
              {cultureHero.subheadline}
            </p>

            <div className="flex flex-wrap items-center gap-4 pt-2">
              <a
                href={cultureHero.ctaHref}
                className="pressable inline-flex items-center justify-center rounded-md bg-[#B98256] px-7 py-3.5 text-[14px] font-medium tracking-[0.2px] text-[#142438] transition-colors duration-150 hover:bg-[#83542C] hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B98256]"
              >
                {cultureHero.ctaLabel}
              </a>
              <a
                href={cultureHero.secondaryCtaHref}
                className="pressable inline-flex items-center justify-center rounded-md border border-[#F4F0E8]/35 bg-transparent px-7 py-3.5 text-[14px] font-medium tracking-[0.2px] text-white transition-colors duration-150 hover:border-[#B98256] hover:text-[#B98256] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B98256]"
              >
                {cultureHero.secondaryCtaLabel}
              </a>
            </div>
          </motion.div>
        </div>
      </section>

      {/* SECTION B — CULTURAL COMMUNITIES (WARM IVORY) */}
      <section
        id="cultural-communities"
        className="border-t border-[#E6E2DA] bg-[#F4F0E8] py-20 text-[#142438] lg:py-28"
      >
        <div className="mx-auto max-w-[1280px] px-6 lg:px-12">
          <div className="grid grid-cols-1 items-center gap-12 lg:grid-cols-12 lg:gap-16">
            <motion.div
              variants={staggerContainer}
              initial={reduceMotion ? false : 'hidden'}
              whileInView="visible"
              viewport={{ once: true, amount: 0.2 }}
              className="lg:col-span-5"
            >
              <motion.p
                variants={fadeUp}
                className="mb-3 text-[12px] leading-4 font-semibold uppercase tracking-[1.2px] text-[#83542C]"
              >
                {culturalBlock.eyebrow}
              </motion.p>
              <motion.h2
                variants={fadeUp}
                className="mb-5 text-[32px] leading-[1.18] font-bold tracking-[-0.015em] text-[#142438] lg:text-[40px]"
              >
                {culturalBlock.headline}
              </motion.h2>
              <motion.p variants={fadeUp} className="mb-8 text-[16px] leading-[26px] text-[#667085]">
                {culturalBlock.subheadline}
              </motion.p>

              <motion.div variants={fadeUp} className="space-y-2 border-t border-[#E6E2DA] pt-4">
                {culturalFocusItems.map((item) => {
                  const isOpen = selectedCulturalId === item.id;
                  return (
                    <div key={item.id} className="border-b border-[#E6E2DA]">
                      <button
                        type="button"
                        aria-expanded={isOpen}
                        onClick={() => setSelectedCulturalId(isOpen ? '' : item.id)}
                        className="flex w-full items-center justify-between gap-4 py-4 text-left transition-colors hover:text-[#83542C] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B98256]"
                      >
                        <div className="flex items-center gap-3">
                          <Sparkles
                            className={`h-4 w-4 shrink-0 ${
                              isOpen ? 'text-[#B98256]' : 'text-[#83542C]/70'
                            }`}
                            aria-hidden="true"
                          />
                          <span className="text-[15px] leading-[22px] font-semibold text-[#142438]">
                            {item.title}
                          </span>
                        </div>
                        <ChevronDown
                          className={`h-4 w-4 shrink-0 text-[#667085] transition-transform duration-200 ${
                            isOpen ? 'rotate-180 text-[#83542C]' : ''
                          }`}
                          aria-hidden="true"
                        />
                      </button>
                      {isOpen && (
                        <div className="pb-4 pl-7 text-[14px] leading-[22px] text-[#667085]">
                          <p className="mb-1.5">{item.summary}</p>
                          <p className="text-[12px] font-medium uppercase tracking-[0.6px] text-[#83542C]">
                            {item.schedule} · {item.venue}
                          </p>
                        </div>
                      )}
                    </div>
                  );
                })}
              </motion.div>
            </motion.div>

            <motion.div
              initial={reduceMotion ? false : { opacity: 0, transform: 'translateY(14px)' }}
              whileInView={{ opacity: 1, transform: 'translateY(0px)' }}
              viewport={{ once: true, amount: 0.2 }}
              transition={{ duration: MOTION_DURATION.reveal, ease: EASE_OUT }}
              className="lg:col-span-7"
            >
              <div className="group relative aspect-[16/10] w-full overflow-hidden rounded-md border border-[#E6E2DA] bg-[#142438]">
                <img
                  src={culturalBlock.imageUrl}
                  alt={culturalBlock.imageAlt}
                  className="h-full w-full object-cover transition-transform duration-500 ease-[cubic-bezier(0.23,1,0.32,1)] pointer-fine:group-hover:scale-[1.03]"
                />
                <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#0B1C30]/85 via-[#0B1C30]/40 to-transparent px-6 py-5 text-white">
                  <p className="text-[12px] font-semibold uppercase tracking-[1px] text-[#B98256]">
                    {culturalBlock.meta?.calloutTitle}
                  </p>
                  <p className="text-[14px] text-[#F4F0E8]/90">
                    {culturalBlock.meta?.primaryImageCaption}
                  </p>
                </div>
              </div>
            </motion.div>
          </div>
        </div>
      </section>

      {/* SECTION C — ARTS & CREATIVE COMMUNITIES (MIDNIGHT INK) */}
      <section id="arts-creative" className="bg-[#142438] py-20 text-white lg:py-28">
        <div className="mx-auto max-w-[1280px] px-6 lg:px-12">
          <div className="grid grid-cols-1 items-center gap-12 lg:grid-cols-12 lg:gap-16">
            <motion.div
              initial={reduceMotion ? false : { opacity: 0, transform: 'translateY(14px)' }}
              whileInView={{ opacity: 1, transform: 'translateY(0px)' }}
              viewport={{ once: true, amount: 0.2 }}
              transition={{ duration: MOTION_DURATION.reveal, ease: EASE_OUT }}
              className="order-2 lg:order-1 lg:col-span-6"
            >
              <div className="group aspect-[4/3] w-full overflow-hidden rounded-md border border-[#38485D] bg-[#223146]">
                <img
                  src={artsBlock.imageUrl}
                  alt={artsBlock.imageAlt}
                  className="h-full w-full object-cover transition-transform duration-500 ease-[cubic-bezier(0.23,1,0.32,1)] pointer-fine:group-hover:scale-[1.03]"
                />
              </div>
            </motion.div>

            <motion.div
              variants={staggerContainer}
              initial={reduceMotion ? false : 'hidden'}
              whileInView="visible"
              viewport={{ once: true, amount: 0.2 }}
              className="order-1 lg:order-2 lg:col-span-6"
            >
              <motion.p
                variants={fadeUp}
                className="mb-3 inline-flex items-center gap-2 text-[12px] leading-4 font-semibold uppercase tracking-[1.2px] text-[#B98256]"
              >
                <Palette className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{artsBlock.eyebrow}</span>
              </motion.p>
              <motion.h2
                variants={fadeUp}
                className="mb-5 text-[32px] leading-[1.18] font-bold tracking-[-0.015em] text-white lg:text-[40px]"
              >
                {artsBlock.headline}
              </motion.h2>
              <motion.p variants={fadeUp} className="mb-8 text-[16px] leading-[26px] text-[#F4F0E8]/80">
                {artsBlock.subheadline}
              </motion.p>

              <motion.div
                variants={fadeUp}
                role="tablist"
                aria-label="Creative disciplines"
                className="grid grid-cols-2 gap-x-6 gap-y-5 sm:grid-cols-3"
              >
                {creativeDisciplines.map((discipline, idx) => {
                  const isSelected = discipline.id === activeDiscipline.id;
                  return (
                    <button
                      key={discipline.id}
                      ref={(el) => {
                        disciplineTabRefs.current[idx] = el;
                      }}
                      type="button"
                      role="tab"
                      tabIndex={isSelected ? 0 : -1}
                      aria-selected={isSelected}
                      onClick={() => setSelectedDisciplineId(discipline.id)}
                      onKeyDown={(e) => {
                        const next = getNextTabIndex(e.key, idx, creativeDisciplines.length);
                        if (next !== null) {
                          e.preventDefault();
                          setSelectedDisciplineId(creativeDisciplines[next].id);
                          disciplineTabRefs.current[next]?.focus();
                        }
                      }}
                      className={`border-t pt-3 text-left transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B98256] ${
                        isSelected
                          ? 'border-[#B98256] text-white'
                          : discipline.highlighted
                            ? 'border-[#B98256]/70 text-[#F4F0E8]/90 hover:text-white'
                            : 'border-[#38485D] text-[#F4F0E8]/80 hover:border-[#B98256]/60 hover:text-white'
                      }`}
                    >
                      <span className="block text-[14px] leading-5 font-semibold tracking-[0.2px]">
                        {discipline.name}
                      </span>
                      <span className="mt-0.5 block text-[12px] text-[#B98256]/90">
                        {isSelected ? 'Selected' : 'View circle'}
                      </span>
                    </button>
                  );
                })}
              </motion.div>

              <div className="mt-7 rounded-md border border-[#38485D] bg-[#223146]/70 p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-[14px] font-semibold text-white">{activeDiscipline.leadGroup}</p>
                  <span className="text-[12px] font-medium text-[#B98256]">{activeDiscipline.cadence}</span>
                </div>
                <p className="mt-1.5 text-[14px] leading-[21px] text-[#F4F0E8]/80">
                  {activeDiscipline.description}
                </p>
              </div>
            </motion.div>
          </div>
        </div>
      </section>
    </>
  );
}
