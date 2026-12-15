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
    index: '01',
    title: 'Academic and Professional Clubs',
    description: 'Debate societies, engineering chapters, and faculty research circles.',
    image: '/images/union/club-academic.jpg',
    alt: 'Students discussing research in the university library',
    categoryFilter: 'Academic',
  },
  {
    id: 'tech',
    index: '02',
    title: 'Technology and Innovation',
    description: 'Software guilds, robotics labs, and campus design collectives.',
    image: '/images/union/club-tech.jpg',
    alt: 'Students building hardware and software prototypes in an innovation lab',
    categoryFilter: 'Technology',
  },
  {
    id: 'culture',
    index: '03',
    title: 'Culture and Arts',
    description: 'Music ensembles, campus theater, literature, and heritage showcases.',
    image: '/images/union/club-culture.jpg',
    alt: 'Students performing traditional and contemporary Ethiopian music and arts',
    categoryFilter: 'Arts & Culture',
  },
  {
    id: 'sports',
    index: '04',
    title: 'Sports and Recreation',
    description: 'Inter-faculty athletics, football leagues, and outdoor trekking.',
    image: '/images/union/club-sports.jpg',
    alt: 'Students running on a lush green campus athletic field',
    categoryFilter: 'Sports',
  },
  {
    id: 'volunteer',
    index: '05',
    title: 'Social and Volunteer Organizations',
    description: 'Environmental stewardship, peer mentorship, and civic outreach.',
    image: '/images/union/club-volunteer.jpg',
    alt: 'Student volunteers planting trees and organizing community outreach on campus',
    categoryFilter: 'Community',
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
      className="bg-[#0B1726] py-20 text-white md:py-28"
    >
      <motion.div
        initial={reduceMotion ? false : 'hidden'}
        whileInView="visible"
        viewport={{ once: true, amount: 0.12 }}
        variants={fadeUp}
        className="mx-auto max-w-7xl px-6 md:px-12"
      >
        <div className="flex flex-col justify-between gap-6 border-b border-white/15 pb-8 md:flex-row md:items-end">
          <div className="flex max-w-2xl flex-col gap-3">
            <div className="flex items-center gap-3">
              <span className="h-px w-8 bg-[#C88A55]" aria-hidden="true" />
              <span className="text-[12px] leading-4 font-semibold uppercase tracking-[0.14em] text-[#C88A55]">
                STUDENT ORGANIZATIONS
              </span>
            </div>
            <h2
              id="community-heading"
              className="font-display text-balance text-[32px] leading-[1.15] font-medium tracking-[-0.02em] text-white md:text-[44px] md:leading-[1.12]"
            >
              Find your people.
            </h2>
            <p className="text-pretty text-[16px] leading-[26px] text-[#F4F0E8]/80">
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
            className="pressable inline-flex shrink-0 items-center justify-center rounded-[4px] border border-[#C88A55] bg-[#C88A55]/10 px-6 py-3.5 text-[14px] leading-5 font-semibold tracking-[0.2px] text-white transition-colors duration-150 hover:bg-[#C88A55] hover:text-[#0B1726] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C88A55]"
          >
            {directoryOpen ? 'Hide Club Directory' : 'Explore All Communities'}
          </button>
        </div>

        {/* Modern 12-Column Asymmetric Bento Grid */}
        <div className="mt-10 grid grid-cols-1 gap-5 md:grid-cols-12">
          {/* Featured Large Tile */}
          <button
            type="button"
            onClick={() => {
              setSelectedCategory(featuredTile.categoryFilter);
              setDirectoryOpen(true);
            }}
            className="icon-nudge-group group relative flex min-h-[400px] flex-col justify-between overflow-hidden rounded-[6px] border border-white/15 bg-[#142438] p-7 text-left md:col-span-5 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C88A55]"
          >
            <img
              src={featuredTile.image}
              alt={featuredTile.alt}
              className="absolute inset-0 h-full w-full object-cover transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-105"
            />
            <div
              aria-hidden="true"
              className="absolute inset-0 bg-gradient-to-t from-[#0B1726] via-[#0B1726]/60 to-[#0B1726]/20"
            />
            <div className="relative z-10 flex items-center justify-between">
              <span className="rounded-[4px] border border-white/20 bg-[#0B1726]/65 px-2.5 py-1 text-[11px] font-semibold tabular-nums text-[#F4F0E8] backdrop-blur-sm">
                {featuredTile.index}
              </span>
              <span className="rounded-full bg-[#C88A55]/90 px-2.5 py-0.5 text-[10.5px] font-semibold uppercase tracking-wider text-[#0B1726]">
                Featured Track
              </span>
            </div>
            <div className="relative z-10 flex flex-col gap-2">
              <h3 className="font-display text-[26px] leading-[32px] font-medium tracking-[-0.01em] text-white">
                {featuredTile.title}
              </h3>
              <p className="text-[14px] leading-[22px] text-[#F4F0E8]/90">
                {featuredTile.description}
              </p>
              <span className="mt-1 inline-flex items-center gap-1.5 text-[13.5px] font-semibold tracking-[0.2px] text-[#C88A55]">
                <span>Explore</span>
                <ArrowRight className="icon-nudge h-4 w-4" aria-hidden="true" />
              </span>
            </div>
          </button>

          {/* 4-Tile Bento Grid */}
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 md:col-span-7">
            {gridTiles.map((tile) => (
              <button
                key={tile.id}
                type="button"
                onClick={() => {
                  setSelectedCategory(tile.categoryFilter);
                  setDirectoryOpen(true);
                }}
                className="icon-nudge-group group relative flex min-h-[260px] flex-col justify-between overflow-hidden rounded-[6px] border border-white/15 bg-[#142438] p-6 text-left cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C88A55]"
              >
                <img
                  src={tile.image}
                  alt={tile.alt}
                  className="absolute inset-0 h-full w-full object-cover transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-105"
                />
                <div
                  aria-hidden="true"
                  className="absolute inset-0 bg-gradient-to-t from-[#0B1726] via-[#0B1726]/60 to-[#0B1726]/15"
                />
                <span className="relative z-10 w-fit rounded-[4px] border border-white/20 bg-[#0B1726]/65 px-2.5 py-0.5 text-[11px] font-semibold tabular-nums text-[#F4F0E8] backdrop-blur-sm">
                  {tile.index}
                </span>
                <div className="relative z-10 flex flex-col gap-1.5">
                  <h3 className="font-display text-[22px] leading-[28px] font-medium tracking-[-0.01em] text-white">
                    {tile.title}
                  </h3>
                  <p className="text-[13.5px] leading-[21px] text-[#F4F0E8]/85">
                    {tile.description}
                  </p>
                  <span className="mt-1 inline-flex items-center gap-1.5 text-[13.5px] font-semibold tracking-[0.2px] text-[#C88A55]">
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
              className="mt-10 rounded-[6px] border border-white/15 bg-[#122236] p-6 md:p-8"
            >
              <div className="mb-6 flex flex-wrap items-center justify-between gap-4 border-b border-white/15 pb-4">
                <div>
                  <span className="text-[11px] font-semibold uppercase tracking-[1.2px] text-[#C88A55]">
                    REGISTERED STUDENT SOCIETIES
                  </span>
                  <h3 className="font-display mt-1 text-[24px] text-white">
                    {selectedCategory === 'All' ? 'All Active Communities' : selectedCategory}
                  </h3>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <Link
                    href="/community/clubs"
                    className="rounded-[4px] border border-[#C88A55]/60 px-3 py-1.5 text-[12px] font-medium text-[#C88A55] transition-colors hover:bg-[#C88A55] hover:text-[#0B1726]"
                  >
                    Full Clubs Directory →
                  </Link>
                  <Link
                    href="/community/academic-innovation"
                    className="rounded-[4px] border border-[#C88A55]/60 px-3 py-1.5 text-[12px] font-medium text-[#C88A55] transition-colors hover:bg-[#C88A55] hover:text-[#0B1726]"
                  >
                    Academic &amp; Innovation Hub →
                  </Link>
                  <Link
                    href="/community/culture-arts-sports"
                    className="rounded-[4px] border border-[#C88A55]/60 px-3 py-1.5 text-[12px] font-medium text-[#C88A55] transition-colors hover:bg-[#C88A55] hover:text-[#0B1726]"
                  >
                    Culture, Arts &amp; Sports →
                  </Link>
                  {['All', 'Academic', 'Technology', 'Arts & Culture', 'Sports', 'Community'].map(
                    (cat) => (
                      <button
                        key={cat}
                        type="button"
                        onClick={() => setSelectedCategory(cat)}
                        className={`rounded-[4px] px-3 py-1.5 text-[12px] font-medium transition-colors cursor-pointer ${
                          selectedCategory === cat
                            ? 'bg-[#C88A55] font-semibold text-[#0B1726]'
                            : 'border border-white/20 text-[#F4F0E8] hover:border-[#C88A55]'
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
                    className="ml-2 inline-flex h-8 w-8 items-center justify-center rounded-[4px] border border-white/20 text-[#F4F0E8] hover:border-[#C88A55] cursor-pointer"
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
                      className="flex flex-col justify-between rounded-[6px] border border-white/15 bg-[#0B1726] p-5"
                    >
                      <div>
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-[11px] font-semibold uppercase tracking-wider text-[#C88A55]">
                            {club.category}
                          </span>
                          <span className="rounded-[4px] bg-[#0F6B5B]/30 px-2 py-0.5 text-[10.5px] font-medium text-[#BFEFD9]">
                            {club.status}
                          </span>
                        </div>
                        <h4 className="mt-2.5 text-[17px] font-semibold text-white">{club.name}</h4>
                        <p className="mt-1.5 text-[13.5px] leading-relaxed text-[#F4F0E8]/80">
                          {club.description}
                        </p>
                      </div>

                      <div className="mt-4 space-y-3 border-t border-white/10 pt-3">
                        <div className="flex items-center justify-between text-[12px] text-[#F4F0E8]/75">
                          <span className="inline-flex items-center gap-1.5 tabular-nums">
                            <Users className="h-3.5 w-3.5 text-[#C88A55]" aria-hidden="true" />
                            {club.membersCount + (isJoined ? 1 : 0)} members
                          </span>
                          <span>{club.schedule}</span>
                        </div>
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => toggleJoin(club.id)}
                            aria-pressed={isJoined}
                            className={`pressable inline-flex flex-1 items-center justify-center gap-1.5 rounded-[4px] py-2 text-[12.5px] font-semibold cursor-pointer ${
                              isJoined
                                ? 'bg-[#0F6B5B] text-white'
                                : 'bg-[#C88A55] text-[#0B1726] hover:bg-[#D99B66]'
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
                            className="rounded-[4px] border border-white/20 px-3 py-2 text-[12px] text-[#F4F0E8] hover:border-[#C88A55]"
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
