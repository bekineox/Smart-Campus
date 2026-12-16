'use client';

import { useState } from 'react';
import Link from 'next/link';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { ArrowRight, Check, Users, X } from 'lucide-react';
import {
  CLUB_DIRECTORY,
  EASE_OUT,
  VIEWPORT_ONCE,
  cardReveal,
  fadeUp,
  staggerContainer,
} from '@/features/landing/union-data';
import { useUnionBlock } from '@/features/landing/useUnionContent';

const DEFAULT_HOME_COMMUNITY = {
  eyebrow: 'STUDENT ORGANIZATIONS',
  headline: 'Find your people.',
  subheadline:
    'Student-led societies, technical collectives, and cultural ensembles shaping life across Arba Minch University.',
  ctaLabel: 'Explore All Communities',
  meta: {
    items: [
      {
        id: 'academic',
        title: 'Academic and Professional Clubs',
        description: 'Debate societies, engineering chapters, and faculty research circles.',
        imageUrl: '/images/union/club-academic.jpg',
        imageAlt: 'Students discussing research in the university library',
        tag: 'Academic',
      },
      {
        id: 'tech',
        title: 'Technology and Innovation',
        description: 'Software guilds, robotics labs, and campus design collectives.',
        imageUrl: '/images/union/club-tech.jpg',
        imageAlt: 'Students building hardware and software prototypes in an innovation lab',
        tag: 'Technology',
      },
      {
        id: 'culture',
        title: 'Culture and Arts',
        description: 'Music ensembles, campus theater, literature, and heritage showcases.',
        imageUrl: '/images/union/club-culture.jpg',
        imageAlt: 'Students performing traditional and contemporary Ethiopian music and arts',
        tag: 'Arts & Culture',
      },
      {
        id: 'sports',
        title: 'Sports and Recreation',
        description: 'Inter-faculty athletics, football leagues, and outdoor trekking.',
        imageUrl: '/images/union/club-sports.jpg',
        imageAlt: 'Students running on a lush green campus athletic field',
        tag: 'Sports',
      },
      {
        id: 'volunteer',
        title: 'Social and Volunteer Organizations',
        description: 'Environmental stewardship, peer mentorship, and civic outreach.',
        imageUrl: '/images/union/club-volunteer.jpg',
        imageAlt: 'Student volunteers planting trees and organizing community outreach on campus',
        tag: 'Community',
      },
    ],
  },
};

const COMMUNITY_TILES = [
  {
    id: 'academic',
    title: 'Academic and Professional Clubs',
    description: 'Debate societies, engineering chapters, and faculty research circles.',
    image: '/images/union/club-academic.jpg',
    alt: 'Students discussing research in the university library',
    categoryFilter: 'Academic',
    featured: true,
  },
  {
    id: 'tech',
    title: 'Technology and Innovation',
    description: 'Software guilds, robotics labs, and campus design collectives.',
    image: '/images/union/club-tech.jpg',
    alt: 'Students building hardware and software prototypes in an innovation lab',
    categoryFilter: 'Technology',
    featured: false,
  },
  {
    id: 'culture',
    title: 'Culture and Arts',
    description: 'Music ensembles, campus theater, literature, and heritage showcases.',
    image: '/images/union/club-culture.jpg',
    alt: 'Students performing traditional and contemporary Ethiopian music and arts',
    categoryFilter: 'Arts & Culture',
    featured: false,
  },
  {
    id: 'sports',
    title: 'Sports and Recreation',
    description: 'Inter-faculty athletics, football leagues, and outdoor trekking.',
    image: '/images/union/club-sports.jpg',
    alt: 'Students running on a lush green campus athletic field',
    categoryFilter: 'Sports',
    featured: false,
  },
  {
    id: 'volunteer',
    title: 'Social and Volunteer Organizations',
    description: 'Environmental stewardship, peer mentorship, and civic outreach.',
    image: '/images/union/club-volunteer.jpg',
    alt: 'Student volunteers planting trees and organizing community outreach on campus',
    categoryFilter: 'Community',
    featured: false,
  },
] as const;

export function CommunityClubsSection() {
  const reduceMotion = useReducedMotion();
  const communityBlock = useUnionBlock('home', 'community', DEFAULT_HOME_COMMUNITY);
  const [directoryOpen, setDirectoryOpen] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [joinedIds, setJoinedIds] = useState<string[]>([]);

  const featuredTile = (communityBlock.meta?.items ?? DEFAULT_HOME_COMMUNITY.meta.items).map((item, idx) => ({
    id: item.id,
    title: item.title,
    description: item.description || COMMUNITY_TILES[idx % COMMUNITY_TILES.length].description,
    image: item.imageUrl || COMMUNITY_TILES[idx % COMMUNITY_TILES.length].image,
    alt: item.imageAlt || COMMUNITY_TILES[idx % COMMUNITY_TILES.length].alt,
    categoryFilter: item.tag || COMMUNITY_TILES[idx % COMMUNITY_TILES.length].categoryFilter,
  }))[0] ?? COMMUNITY_TILES[0];
  const gridTiles = (communityBlock.meta?.items ?? DEFAULT_HOME_COMMUNITY.meta.items)
    .slice(1)
    .map((item, idx) => {
      const def = COMMUNITY_TILES[(idx + 1) % COMMUNITY_TILES.length];
      return {
        id: item.id,
        title: item.title,
        description: item.description || def.description,
        image: item.imageUrl || def.image,
        alt: item.imageAlt || def.alt,
        categoryFilter: item.tag || def.categoryFilter,
      };
    });

  const visibleClubs =
    selectedCategory === 'All'
      ? CLUB_DIRECTORY
      : CLUB_DIRECTORY.filter((c) => c.category === selectedCategory);

  const toggleJoin = (id: string) => {
    setJoinedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  return (
    <section
      id="community"
      aria-labelledby="community-heading"
      className="bg-[#09090D] py-16 text-white md:py-24"
    >
      <motion.div
        initial={reduceMotion ? false : 'hidden'}
        whileInView="visible"
        viewport={VIEWPORT_ONCE}
        variants={staggerContainer}
        className="mx-auto max-w-7xl px-6 md:px-12"
      >
        <motion.div variants={fadeUp} className="flex flex-col justify-between gap-6 border-b border-white/10 pb-8 md:flex-row md:items-end">
          <div className="flex max-w-2xl flex-col gap-2">
            <span className="text-[12px] leading-4 font-semibold uppercase tracking-[1.2px] text-[var(--accent-signal)]">
              {communityBlock.eyebrow}
            </span>
            <h2
              id="community-heading"
              className="text-balance text-[28px] leading-[34px] font-medium tracking-[-0.25px] text-white md:text-[40px] md:leading-[46px] md:tracking-[-0.5px]"
            >
              {communityBlock.headline}
            </h2>
            <p className="text-pretty text-[16px] leading-[26px] text-zinc-100">
              {communityBlock.subheadline}
            </p>
          </div>

          <button
            type="button"
            onClick={() => {
              setSelectedCategory('All');
              setDirectoryOpen((prev) => !prev);
            }}
            aria-expanded={directoryOpen}
            className="pressable inline-flex shrink-0 items-center justify-center rounded-md border border-[var(--accent-signal)] px-6 py-4 text-[14px] leading-5 font-medium tracking-[0.2px] text-white transition-colors duration-150 hover:bg-primary hover:text-primary-foreground cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-signal)]"
          >
            {directoryOpen ? 'Hide Club Directory' : communityBlock.ctaLabel}
          </button>
        </motion.div>

        {/* Asymmetric Editorial Tile Composition (5 Categories) */}
        <motion.div variants={staggerContainer} className="mt-12 grid grid-cols-1 gap-6 md:grid-cols-12">
          {/* Tile 1: Large Portrait */}
          <motion.button
            variants={cardReveal}
            type="button"
            onClick={() => {
              setSelectedCategory(featuredTile.categoryFilter);
              setDirectoryOpen(true);
            }}
            className="icon-nudge-group group relative flex min-h-[380px] flex-col justify-end overflow-hidden rounded-md bg-[#111116] p-6 text-left md:col-span-5 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-signal)]"
          >
            <img
              src={featuredTile.image}
              alt={featuredTile.alt}
              className="media-zoom absolute inset-0 h-full w-full object-cover"
            />
            <div
              aria-hidden="true"
              className="absolute inset-0 bg-gradient-to-t from-[#09090D] via-[#111116]/60 to-transparent"
            />
            <div className="relative z-10 flex flex-col gap-1.5">
              <h3 className="text-[24px] leading-[30px] font-medium tracking-[-0.15px] text-white">
                {featuredTile.title}
              </h3>
              <p className="text-[14px] leading-[22px] text-zinc-100">{featuredTile.description}</p>
              <span className="mt-1 inline-flex items-center gap-1.5 text-[14px] font-medium tracking-[0.2px] text-[var(--accent-signal)]">
                <span>Explore</span>
                <ArrowRight className="icon-nudge h-4 w-4" aria-hidden="true" />
              </span>
            </div>
          </motion.button>

          {/* Tiles 2-5 Grid */}
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 md:col-span-7">
            {gridTiles.map((tile, idx) => (
              <motion.button
                variants={cardReveal}
                key={tile.id}
                type="button"
                onClick={() => {
                  setSelectedCategory(tile.categoryFilter);
                  setDirectoryOpen(true);
                }}
                className={`icon-nudge-group group relative flex flex-col justify-end overflow-hidden rounded-md bg-[#111116] p-6 text-left cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-signal)] ${
                  idx < 2 ? 'min-h-[280px]' : 'min-h-[260px]'
                }`}
              >
                <img
                  src={tile.image}
                  alt={tile.alt}
                  className="media-zoom absolute inset-0 h-full w-full object-cover"
                />
                <div
                  aria-hidden="true"
                  className="absolute inset-0 bg-gradient-to-t from-[#09090D] via-[#111116]/60 to-transparent"
                />
                <div className="relative z-10 flex flex-col gap-1.5">
                  <h3 className="text-[24px] leading-[30px] font-medium tracking-[-0.15px] text-white">
                    {tile.title}
                  </h3>
                  <p className="text-[14px] leading-[22px] text-zinc-100">{tile.description}</p>
                  <span className="mt-1 inline-flex items-center gap-1.5 text-[14px] font-medium tracking-[0.2px] text-[var(--accent-signal)]">
                    <span>Explore</span>
                    <ArrowRight className="icon-nudge h-4 w-4" aria-hidden="true" />
                  </span>
                </div>
              </motion.button>
            ))}
          </div>
        </motion.div>

        {/* Interactive Club Directory Drawer/Panel */}
        <AnimatePresence>
          {directoryOpen && (
            <motion.div
              initial={
                reduceMotion
                  ? { opacity: 0 }
                  : { opacity: 0, transform: 'translateY(10px)' }
              }
              animate={{ opacity: 1, transform: 'translateY(0px)' }}
              exit={
                reduceMotion
                  ? { opacity: 0 }
                  : { opacity: 0, transform: 'translateY(6px)' }
              }
              transition={{ duration: 0.22, ease: EASE_OUT }}
              className="mt-10 rounded-md border border-white/10 bg-[#09090D] p-6 md:p-8"
            >
              <div className="mb-6 flex flex-wrap items-center justify-between gap-4 border-b border-white/10 pb-4">
                <div>
                  <span className="text-[11px] font-semibold uppercase tracking-[1.2px] text-[var(--accent-signal)]">
                    REGISTERED STUDENT SOCIETIES
                  </span>
                  <h3 className="mt-1 text-[24px] text-white">
                    {selectedCategory === 'All' ? 'All Active Communities' : selectedCategory}
                  </h3>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <Link
                    href="/community/clubs"
                    className="rounded-md border border-[var(--accent-signal)]/60 px-3 py-1.5 text-[12px] font-medium text-[var(--accent-signal)] transition-colors hover:bg-primary hover:text-primary-foreground"
                  >
                    Full Clubs Directory →
                  </Link>
                  <Link
                    href="/community/academic-innovation"
                    className="rounded-md border border-[var(--accent-signal)]/60 px-3 py-1.5 text-[12px] font-medium text-[var(--accent-signal)] transition-colors hover:bg-primary hover:text-primary-foreground"
                  >
                    Academic &amp; Innovation Hub →
                  </Link>
                  <Link
                    href="/community/culture-arts-sports"
                    className="rounded-md border border-[var(--accent-signal)]/60 px-3 py-1.5 text-[12px] font-medium text-[var(--accent-signal)] transition-colors hover:bg-primary hover:text-primary-foreground"
                  >
                    Culture, Arts &amp; Sports →
                  </Link>
                  {['All', 'Academic', 'Technology', 'Arts & Culture', 'Sports', 'Community'].map(
                    (cat) => (
                      <button
                        key={cat}
                        type="button"
                        onClick={() => setSelectedCategory(cat)}
                        className={`rounded-md px-3 py-1.5 text-[12px] font-medium transition-colors cursor-pointer ${
                          selectedCategory === cat
                            ? 'bg-white text-[#09090D]'
                            : 'border border-white/10 text-zinc-100 hover:border-[#60A5FA]'
                        }`}
                      >
                        {cat}
                      </button>
                    )
                  )}
                  <button
                    type="button"
                    onClick={() => setDirectoryOpen(false)}
                    aria-label="Close club directory"
                    className="ml-2 inline-flex h-8 w-8 items-center justify-center rounded-md border border-white/10 text-zinc-100 hover:border-[var(--accent-signal)] cursor-pointer"
                  >
                    <X className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
                {visibleClubs.map((club) => {
                  const isJoined = joinedIds.includes(club.id);
                  return (
                    <div
                      key={club.id}
                      className="flex flex-col justify-between overflow-hidden rounded-md border border-white/10 bg-[#09090D]"
                    >
                      {club.image && (
                        <div className="overflow-hidden border-b border-white/10">
                          <img
                            src={club.image}
                            alt={club.imageAlt || club.name}
                            className="aspect-[16/9] w-full object-cover"
                          />
                        </div>
                      )}
                      <div className="flex flex-1 flex-col justify-between p-5">
                        <div>
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-[11px] font-semibold uppercase tracking-wider text-[var(--accent-signal)]">
                              {club.category}
                            </span>
                            <span className="rounded-md bg-[#3B82F6] px-2 py-0.5 text-[10.5px] font-medium text-[#DEF7E8]">
                              {club.status}
                            </span>
                          </div>
                          <h4 className="mt-2.5 text-[17px] font-semibold text-white">{club.name}</h4>
                          <p className="mt-1.5 text-[13.5px] leading-relaxed text-zinc-300">
                            {club.description}
                          </p>
                        </div>

                        <div className="mt-4 space-y-3 border-t border-white/10 pt-3">
                          <div className="flex items-center justify-between text-[12px] text-zinc-300">
                            <span className="inline-flex items-center gap-1.5">
                              <Users className="h-3.5 w-3.5 text-[var(--accent-signal)]" aria-hidden="true" />
                              {club.membersCount + (isJoined ? 1 : 0)} members
                            </span>
                            <span>{club.schedule}</span>
                          </div>
                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => toggleJoin(club.id)}
                              aria-pressed={isJoined}
                              className={`pressable inline-flex flex-1 items-center justify-center gap-1.5 rounded-md py-2 text-[12.5px] font-medium cursor-pointer ${
                                isJoined
                                  ? 'bg-[#3B82F6] text-white'
                                  : 'bg-white text-[#09090D] hover:bg-zinc-200'
                              }`}
                            >
                              {isJoined ? (
                                <>
                                  <Check className="h-3.5 w-3.5" aria-hidden="true" />
                                  <span>Interest Saved</span>
                                </>
                              ) : (
                                <span>Request to Join</span>
                              )}
                            </button>
                            <Link
                              href="/register"
                              className="rounded-md border border-white/10 px-3 py-2 text-[12px] text-zinc-100 hover:border-[var(--accent-signal)]"
                            >
                              Portal
                            </Link>
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </motion.div>
    </section>
  );
}
