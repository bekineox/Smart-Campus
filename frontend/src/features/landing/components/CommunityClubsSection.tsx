'use client';

import { useState } from 'react';
import Link from 'next/link';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { ArrowRight, Check, Users, X } from 'lucide-react';
import {
  CLUB_DIRECTORY,
  EASE_OUT,
  fadeUp,
} from '@/features/landing/union-data';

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
  const [directoryOpen, setDirectoryOpen] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [joinedIds, setJoinedIds] = useState<string[]>([]);

  const featuredTile = COMMUNITY_TILES[0];
  const gridTiles = COMMUNITY_TILES.slice(1);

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
      className="border-b border-[#E2E8F0] bg-[#F8FAFC] py-16 text-[#0F172A] md:py-24"
    >
      <motion.div
        initial={reduceMotion ? false : 'hidden'}
        whileInView="visible"
        viewport={{ once: true, amount: 0.12 }}
        variants={fadeUp}
        className="mx-auto max-w-7xl px-6 md:px-12"
      >
        <div className="flex flex-col justify-between gap-6 border-b border-[#E2E8F0] pb-8 md:flex-row md:items-end">
          <div className="flex max-w-2xl flex-col gap-2">
            <span className="text-[12px] leading-4 font-semibold uppercase tracking-[1.2px] text-[#2563EB]">
              STUDENT ORGANIZATIONS
            </span>
            <h2
              id="community-heading"
              className="font-display text-balance text-[28px] leading-[34px] font-medium tracking-[-0.25px] text-[#0F172A] md:text-[40px] md:leading-[46px] md:tracking-[-0.5px]"
            >
              Find your people.
            </h2>
            <p className="text-pretty text-[16px] leading-[26px] text-[#475569]">
              Student-led societies, technical collectives, and cultural ensembles shaping life
              across Arba Minch University.
            </p>
          </div>

          <button
            type="button"
            onClick={() => {
              setSelectedCategory('All');
              setDirectoryOpen((prev) => !prev);
            }}
            aria-expanded={directoryOpen}
            className="pressable inline-flex shrink-0 items-center justify-center rounded-md bg-[#0D9488] px-6 py-3.5 text-[14px] leading-5 font-semibold tracking-[0.1px] text-white shadow-xs transition-colors duration-150 hover:bg-[#0F766E] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0D9488]"
          >
            {directoryOpen ? 'Hide Club Directory' : 'Explore All Communities'}
          </button>
        </div>

        {/* Light Card Composition (5 Categories) */}
        <div className="mt-12 grid grid-cols-1 gap-6 md:grid-cols-12">
          {/* Tile 1: Featured Portrait Card */}
          <button
            type="button"
            onClick={() => {
              setSelectedCategory(featuredTile.categoryFilter);
              setDirectoryOpen(true);
            }}
            className="icon-nudge-group card-lift group relative flex min-h-[380px] flex-col justify-end overflow-hidden rounded-xl border border-[#E2E8F0] bg-white p-6 text-left shadow-sm md:col-span-5 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB]"
          >
            <img
              src={featuredTile.image}
              alt={featuredTile.alt}
              className="absolute inset-0 h-full w-full object-cover transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-105"
            />
            <div
              aria-hidden="true"
              className="absolute inset-0 bg-gradient-to-t from-[#0F172A]/90 via-[#0F172A]/45 to-transparent"
            />
            <div className="relative z-10 flex flex-col gap-1.5">
              <span className="w-fit rounded-full bg-[#F97316] px-2.5 py-0.5 text-[10.5px] font-semibold uppercase tracking-wider text-white">
                Academic
              </span>
              <h3 className="font-display text-[24px] leading-[30px] font-medium tracking-[-0.15px] text-white">
                {featuredTile.title}
              </h3>
              <p className="text-[14px] leading-[22px] text-[#E2E8F0]">
                {featuredTile.description}
              </p>
              <span className="mt-1 inline-flex items-center gap-1.5 text-[14px] font-semibold tracking-[0.1px] text-[#5EEAD4]">
                <span>Explore</span>
                <ArrowRight className="icon-nudge h-4 w-4" aria-hidden="true" />
              </span>
            </div>
          </button>

          {/* Tiles 2-5 Grid */}
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 md:col-span-7">
            {gridTiles.map((tile, idx) => (
              <button
                key={tile.id}
                type="button"
                onClick={() => {
                  setSelectedCategory(tile.categoryFilter);
                  setDirectoryOpen(true);
                }}
                className={`icon-nudge-group card-lift group relative flex flex-col justify-end overflow-hidden rounded-xl border border-[#E2E8F0] bg-white p-6 text-left shadow-sm cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB] ${
                  idx < 2 ? 'min-h-[280px]' : 'min-h-[260px]'
                }`}
              >
                <img
                  src={tile.image}
                  alt={tile.alt}
                  className="absolute inset-0 h-full w-full object-cover transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-105"
                />
                <div
                  aria-hidden="true"
                  className="absolute inset-0 bg-gradient-to-t from-[#0F172A]/90 via-[#0F172A]/45 to-transparent"
                />
                <div className="relative z-10 flex flex-col gap-1.5">
                  <h3 className="font-display text-[22px] leading-[28px] font-medium tracking-[-0.15px] text-white">
                    {tile.title}
                  </h3>
                  <p className="text-[14px] leading-[22px] text-[#E2E8F0]">{tile.description}</p>
                  <span className="mt-1 inline-flex items-center gap-1.5 text-[14px] font-semibold tracking-[0.1px] text-[#5EEAD4]">
                    <span>Explore</span>
                    <ArrowRight className="icon-nudge h-4 w-4" aria-hidden="true" />
                  </span>
                </div>
              </button>
            ))}
          </div>
        </div>

        {/* Interactive Club Directory Drawer/Panel */}
        <AnimatePresence>
          {directoryOpen && (
            <motion.div
              initial={
                reduceMotion ? { opacity: 0 } : { opacity: 0, transform: 'translateY(10px)' }
              }
              animate={{ opacity: 1, transform: 'translateY(0px)' }}
              exit={
                reduceMotion ? { opacity: 0 } : { opacity: 0, transform: 'translateY(6px)' }
              }
              transition={{ duration: 0.22, ease: EASE_OUT }}
              className="mt-10 rounded-xl border border-[#E2E8F0] bg-white p-6 shadow-md md:p-8"
            >
              <div className="mb-6 flex flex-wrap items-center justify-between gap-4 border-b border-[#E2E8F0] pb-4">
                <div>
                  <span className="text-[11px] font-semibold uppercase tracking-[1.2px] text-[#2563EB]">
                    REGISTERED STUDENT SOCIETIES
                  </span>
                  <h3 className="font-display mt-1 text-[24px] text-[#0F172A]">
                    {selectedCategory === 'All' ? 'All Active Communities' : selectedCategory}
                  </h3>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <Link
                    href="/community/clubs"
                    className="rounded-md border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-1.5 text-[12px] font-semibold text-[#2563EB] transition-colors hover:border-[#2563EB] hover:bg-[#EFF6FF]"
                  >
                    Full Clubs Directory →
                  </Link>
                  <Link
                    href="/community/academic-innovation"
                    className="rounded-md border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-1.5 text-[12px] font-semibold text-[#2563EB] transition-colors hover:border-[#2563EB] hover:bg-[#EFF6FF]"
                  >
                    Academic &amp; Innovation Hub →
                  </Link>
                  <Link
                    href="/community/culture-arts-sports"
                    className="rounded-md border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-1.5 text-[12px] font-semibold text-[#2563EB] transition-colors hover:border-[#2563EB] hover:bg-[#EFF6FF]"
                  >
                    Culture, Arts &amp; Sports →
                  </Link>
                  {['All', 'Academic', 'Technology', 'Arts & Culture', 'Sports', 'Community'].map(
                    (cat) => (
                      <button
                        key={cat}
                        type="button"
                        onClick={() => setSelectedCategory(cat)}
                        className={`rounded-md px-3 py-1.5 text-[12px] font-semibold transition-colors cursor-pointer ${
                          selectedCategory === cat
                            ? 'bg-[#2563EB] text-white'
                            : 'border border-[#E2E8F0] bg-white text-[#475569] hover:border-[#2563EB] hover:text-[#2563EB]'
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
                    className="ml-2 inline-flex h-8 w-8 items-center justify-center rounded-md border border-[#E2E8F0] text-[#475569] hover:border-[#2563EB] hover:text-[#0F172A] cursor-pointer"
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
                      className="flex flex-col justify-between rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-5"
                    >
                      <div>
                        <div className="flex items-center justify-between gap-2">
                          <span className="rounded-full bg-[#FFF7ED] px-2.5 py-0.5 text-[10.5px] font-semibold uppercase tracking-wider text-[#C2410C]">
                            {club.category}
                          </span>
                          <span className="rounded-full bg-[#CCFBF1] px-2.5 py-0.5 text-[10.5px] font-semibold text-[#0F766E]">
                            {club.status}
                          </span>
                        </div>
                        <h4 className="mt-2.5 text-[17px] font-semibold text-[#0F172A]">
                          {club.name}
                        </h4>
                        <p className="mt-1.5 text-[13.5px] leading-relaxed text-[#475569]">
                          {club.description}
                        </p>
                      </div>

                      <div className="mt-4 space-y-3 border-t border-[#E2E8F0] pt-3">
                        <div className="flex items-center justify-between text-[12px] text-[#475569]">
                          <span className="inline-flex items-center gap-1.5 tabular-nums">
                            <Users className="h-3.5 w-3.5 text-[#2563EB]" aria-hidden="true" />
                            {club.membersCount + (isJoined ? 1 : 0)} members
                          </span>
                          <span>{club.schedule}</span>
                        </div>
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => toggleJoin(club.id)}
                            aria-pressed={isJoined}
                            className={`pressable inline-flex flex-1 items-center justify-center gap-1.5 rounded-md py-2 text-[12.5px] font-semibold cursor-pointer ${
                              isJoined
                                ? 'bg-[#0F766E] text-white'
                                : 'bg-[#0D9488] text-white hover:bg-[#0F766E]'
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
                            className="rounded-md border border-[#E2E8F0] bg-white px-3 py-2 text-[12px] font-medium text-[#0F172A] hover:border-[#2563EB] hover:text-[#2563EB]"
                          >
                            Portal
                          </Link>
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
