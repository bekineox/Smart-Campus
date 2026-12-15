'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import { motion, useReducedMotion } from 'framer-motion';
import { ArrowRight } from 'lucide-react';
import {
  CLUB_DIRECTORY_CATEGORIES,
  STUDENT_ORGANIZATIONS,
  type StudentOrgProfile,
} from '@/features/landing/clubs-data';
import { fadeUp, staggerContainer } from '@/features/landing/union-data';
import { mergeClubsWithCms, useUnionBlock, useUnionContent } from '@/features/landing/useUnionContent';

interface ClubsHeroAndDirectoryProps {
  onSelectOrg: (org: StudentOrgProfile) => void;
  onOpenRegister: () => void;
}

const DEFAULT_CLUBS_HERO = {
  headline: 'Find your people. Build your community.',
  subheadline:
    'Discover student-led societies, technical guilds, cultural circles, and service organizations open to every Arba Minch University student.',
  imageUrl: '/images/union/clubs-hero.jpg',
  imageAlt: 'Arba Minch University student clubs fair on campus lawn',
};

export function ClubsHeroAndDirectory({
  onSelectOrg,
  onOpenRegister,
}: ClubsHeroAndDirectoryProps) {
  const reduceMotion = useReducedMotion();
  const { clubs: liveClubs } = useUnionContent();
  const clubsHero = useUnionBlock('community-clubs', 'hero', DEFAULT_CLUBS_HERO);
  const allOrganizations = useMemo(
    () => mergeClubsWithCms(STUDENT_ORGANIZATIONS, liveClubs),
    [liveClubs]
  );
  const [searchQuery, setSearchQuery] = useState('');
  const [deptFilter, setDeptFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [activeCategory, setActiveCategory] = useState('all');

  const filteredOrgs = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return allOrganizations.filter((org) => {
      const matchesName =
        !q ||
        org.name.toLowerCase().includes(q) ||
        org.description.toLowerCase().includes(q) ||
        org.category.toLowerCase().includes(q);
      const matchesCat = activeCategory === 'all' || org.category === activeCategory;
      const matchesDept = deptFilter === 'all' || org.dept === deptFilter;
      const matchesStatus = statusFilter === 'all' || org.status === statusFilter;
      return matchesName && matchesCat && matchesDept && matchesStatus;
    });
  }, [allOrganizations, searchQuery, activeCategory, deptFilter, statusFilter]);

  const featuredOrgs = filteredOrgs.filter((org) => org.featured);
  const directoryOrgs = filteredOrgs.filter((org) => !org.featured);

  const resetFilters = () => {
    setSearchQuery('');
    setDeptFilter('all');
    setStatusFilter('all');
    setActiveCategory('all');
  };

  return (
    <>
      {/* A. Hero Section */}
      <section
        aria-labelledby="clubs-hero-heading"
        className="relative flex min-h-[80vh] items-end overflow-hidden bg-[#142438] text-white"
      >
        <img
          src={clubsHero.imageUrl}
          alt={clubsHero.imageAlt}
          className="absolute inset-0 h-full w-full object-cover"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-t from-[#142438] via-[#142438]/80 to-[#142438]/55"
        />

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
                Clubs &amp; Organizations
              </span>
            </motion.nav>

            <motion.h1
              id="clubs-hero-heading"
              variants={fadeUp}
              className="font-display text-balance text-[36px] leading-[1.12] font-medium tracking-[-0.02em] text-white sm:text-[48px] md:text-[64px] md:leading-[70px] md:tracking-[-1px]"
            >
              {clubsHero.headline}
            </motion.h1>

            <motion.p
              variants={fadeUp}
              className="max-w-2xl text-pretty text-[18px] leading-[28px] text-[#F4F0E8]"
            >
              {clubsHero.subheadline}
            </motion.p>

            <motion.div variants={fadeUp} className="flex flex-wrap items-center gap-4 pt-2">
              <a
                href="#club-discovery"
                className="pressable inline-flex items-center justify-center rounded-[2px] bg-[#B98256] px-8 py-4 text-[14px] leading-5 font-medium tracking-[0.2px] text-[#142438] transition-colors duration-150 hover:bg-[#83542C] hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B98256]"
              >
                Explore Clubs
              </a>
              <button
                type="button"
                onClick={onOpenRegister}
                className="pressable inline-flex items-center justify-center rounded-[2px] border border-[#F4F0E8] px-8 py-4 text-[14px] leading-5 font-medium tracking-[0.2px] text-white transition-colors duration-150 hover:bg-white hover:text-[#142438] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F4F0E8]"
              >
                Register a Club
              </button>
            </motion.div>
          </motion.div>
        </div>
      </section>

      {/* B & C. Club Discovery + Featured Organizations (Warm Ivory) */}
      <section
        id="club-discovery"
        aria-labelledby="club-discovery-heading"
        className="bg-[#F4F0E8] py-16 text-[#142438] md:py-24"
      >
        <motion.div
          initial={reduceMotion ? false : 'hidden'}
          whileInView="visible"
          viewport={{ once: true, amount: 0.1 }}
          variants={fadeUp}
          className="mx-auto max-w-7xl px-6 md:px-12"
        >
          <div className="flex flex-col justify-between gap-6 border-b border-[#E6E2DA] pb-8 lg:flex-row lg:items-end">
            <div className="flex max-w-2xl flex-col gap-2">
              <span className="text-[12px] leading-4 font-semibold uppercase tracking-[1.2px] text-[#83542C]">
                DIRECTORY · /COMMUNITY/CLUBS
              </span>
              <h2
                id="club-discovery-heading"
                className="font-display text-balance text-[28px] leading-[34px] font-medium tracking-[-0.25px] text-[#142438] md:text-[40px] md:leading-[46px] md:tracking-[-0.5px]"
              >
                Explore student communities.
              </h2>
            </div>

            {/* Search + Department + Membership Status Controls */}
            <div className="grid w-full grid-cols-1 gap-2 sm:grid-cols-3 lg:w-auto">
              <div>
                <label htmlFor="club-search" className="sr-only">
                  Search clubs by name
                </label>
                <input
                  id="club-search"
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search clubs by name..."
                  className="w-full rounded-[2px] border border-[#E6E2DA] bg-white px-4 py-2 text-[14px] text-[#142438] placeholder:text-[#667085] focus:border-[#B98256] focus:outline-none"
                />
              </div>

              <div>
                <label htmlFor="dept-filter" className="sr-only">
                  Filter by department
                </label>
                <select
                  id="dept-filter"
                  value={deptFilter}
                  onChange={(e) => setDeptFilter(e.target.value)}
                  className="w-full rounded-[2px] border border-[#E6E2DA] bg-white px-3 py-2 text-[14px] text-[#142438] focus:border-[#B98256] focus:outline-none"
                >
                  <option value="all">All Campuses / Depts</option>
                  <option value="technology">Institute of Technology</option>
                  <option value="natural">Natural &amp; Computational</option>
                  <option value="social">Social Sciences &amp; Law</option>
                  <option value="cross">Cross-Campus</option>
                </select>
              </div>

              <div>
                <label htmlFor="status-filter" className="sr-only">
                  Filter by membership status
                </label>
                <select
                  id="status-filter"
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value)}
                  className="w-full rounded-[2px] border border-[#E6E2DA] bg-white px-3 py-2 text-[14px] text-[#142438] focus:border-[#B98256] focus:outline-none"
                >
                  <option value="all">All Statuses</option>
                  <option value="open">Open for Membership</option>
                  <option value="selective">Application Required</option>
                </select>
              </div>
            </div>
          </div>

          {/* Category Filter Strip */}
          <div
            className="flex flex-wrap items-center gap-2 border-b border-[#E6E2DA] py-6"
            role="group"
            aria-label="Club category filters"
          >
            {CLUB_DIRECTORY_CATEGORIES.map((pill) => {
              const isActive = activeCategory === pill.value;
              return (
                <button
                  key={pill.value}
                  type="button"
                  onClick={() => setActiveCategory(pill.value)}
                  aria-pressed={isActive}
                  className={`pressable rounded-[2px] px-4 py-1.5 text-[12px] leading-4 font-semibold tracking-[0.8px] transition-colors cursor-pointer ${
                    isActive
                      ? 'bg-[#142438] text-white'
                      : 'border border-[#E6E2DA] bg-white text-[#142438] hover:border-[#B98256]'
                  }`}
                >
                  {pill.label}
                </button>
              );
            })}
          </div>

          {/* Directory Results */}
          <div className="mt-12">
            <div className="mb-6 flex items-center justify-between">
              <h3 className="text-[12px] leading-4 font-semibold uppercase tracking-[0.8px] text-[#83542C]">
                Featured Organizations
              </h3>
              <span className="text-[14px] leading-[22px] tabular-nums text-[#223146]">
                Showing {filteredOrgs.length} organization{filteredOrgs.length === 1 ? '' : 's'}
              </span>
            </div>

            {filteredOrgs.length === 0 ? (
              <div
                role="status"
                className="rounded-[2px] border border-[#E6E2DA] bg-white p-12 text-center"
              >
                <p className="text-[16px] leading-[26px] text-[#223146]">
                  No student organizations match your current filters.
                </p>
                <button
                  type="button"
                  onClick={resetFilters}
                  className="pressable mt-4 rounded-[2px] bg-[#142438] px-5 py-2 text-[13px] font-medium text-white hover:bg-[#83542C] cursor-pointer"
                >
                  Reset Filters
                </button>
              </div>
            ) : (
              <>
                {featuredOrgs.length > 0 && (
                  <div className="mb-12 grid grid-cols-1 gap-8 lg:grid-cols-12">
                    {featuredOrgs.map((org) => (
                      <article
                        key={org.id}
                        className={`group flex flex-col overflow-hidden rounded-[2px] border border-[#E6E2DA] bg-white ${
                          featuredOrgs.length === 1
                            ? 'lg:col-span-12'
                            : org.featuredCols ?? 'lg:col-span-6'
                        }`}
                      >
                        <div
                          className={`overflow-hidden ${
                            org.id === 'eng-innovation' ? 'aspect-[16/9]' : 'aspect-[4/3]'
                          }`}
                        >
                          <img
                            src={org.cover}
                            alt={org.name}
                            className="h-full w-full object-cover transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-105"
                          />
                        </div>

                        <div className="flex flex-1 flex-col justify-between gap-4 p-8">
                          <div className="flex flex-col gap-2">
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <span className="text-[12px] leading-4 font-semibold uppercase tracking-[1.2px] text-[#83542C]">
                                {org.subLabel}
                              </span>
                              <span className="text-[12px] leading-4 font-semibold uppercase tracking-[1.2px] text-[#364B41]">
                                {org.statusLabel}
                              </span>
                            </div>
                            <h4 className="font-display text-[24px] leading-[30px] font-medium tracking-[-0.2px] text-[#142438] md:text-[32px] md:leading-[38px]">
                              {org.name}
                            </h4>
                            <p className="text-[15px] leading-[24px] text-[#667085]">
                              {org.description}
                            </p>
                          </div>

                          <div className="flex flex-wrap items-center justify-between gap-4 border-t border-[#E6E2DA] pt-4">
                            <span className="text-[14px] leading-[22px] tabular-nums text-[#667085]">
                              {org.memberLabel}
                            </span>
                            <button
                              type="button"
                              onClick={() => onSelectOrg(org)}
                              className="icon-nudge-group inline-flex items-center gap-1.5 text-[14px] font-medium tracking-[0.2px] text-[#142438] transition-colors hover:text-[#83542C] cursor-pointer"
                            >
                              <span>View Organization</span>
                              <ArrowRight className="icon-nudge h-4 w-4" aria-hidden="true" />
                            </button>
                          </div>
                        </div>
                      </article>
                    ))}
                  </div>
                )}

                {directoryOrgs.length > 0 && (
                  <>
                    <h3 className="mb-4 text-[12px] leading-4 font-semibold uppercase tracking-[0.8px] text-[#364B41]">
                      Directory &amp; Recently Added Clubs
                    </h3>
                    <div className="divide-y divide-[#E6E2DA] rounded-[2px] border-y border-[#E6E2DA] bg-white px-6">
                      {directoryOrgs.map((org) => (
                        <article
                          key={org.id}
                          className="grid grid-cols-1 items-center gap-4 py-6 md:grid-cols-12"
                        >
                          <div className="md:col-span-5">
                            <span
                              className={`text-[12px] leading-4 font-semibold uppercase tracking-[1.2px] ${
                                org.status === 'selective' || org.dept === 'cross'
                                  ? 'text-[#364B41]'
                                  : 'text-[#83542C]'
                              }`}
                            >
                              {org.subLabel}
                            </span>
                            <h4 className="mt-1 text-[20px] leading-7 font-semibold tracking-[-0.1px] text-[#142438]">
                              {org.name}
                            </h4>
                          </div>
                          <p className="text-[14px] leading-[22px] text-[#667085] md:col-span-4">
                            {org.description}
                          </p>
                          <div className="flex items-center md:col-span-3 md:justify-end">
                            <button
                              type="button"
                              onClick={() => onSelectOrg(org)}
                              className="text-[14px] font-medium tracking-[0.2px] text-[#142438] underline decoration-[#B98256] underline-offset-4 transition-colors hover:text-[#83542C] cursor-pointer"
                            >
                              View Organization
                            </button>
                          </div>
                        </article>
                      ))}
                    </div>
                  </>
                )}
              </>
            )}
          </div>
        </motion.div>
      </section>
    </>
  );
}
