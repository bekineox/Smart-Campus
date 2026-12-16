'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import { motion, useReducedMotion } from 'framer-motion';
import {
  ArrowRight,
  CalendarClock,
  LayoutGrid,
  List,
  MapPin,
  RotateCcw,
  Search,
  Users,
  X,
} from 'lucide-react';
import {
  CLUB_DIRECTORY_CATEGORIES,
  STUDENT_ORGANIZATIONS,
  type StudentOrgProfile,
} from '@/features/landing/clubs-data';
import { fadeUp, staggerContainer } from '@/features/landing/union-data';
import {
  mergeClubsWithCms,
  useUnionBlock,
  useUnionContent,
} from '@/features/landing/useUnionContent';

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

function parseMemberCount(label: string): number {
  const match = label.match(/\d[\d,]*/);
  if (!match) return 0;
  return Number.parseInt(match[0].replace(/,/g, ''), 10) || 0;
}

function getPresidentDisplay(org: StudentOrgProfile): { name: string; initials: string } {
  const rawName = (org.presidentName || org.contact.split('·')[0] || 'Club Coordinator').trim();
  const initials = rawName
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase() ?? '')
    .join('');
  return { name: rawName, initials: initials || org.logo };
}

function ClubPresidentStrip({
  org,
  compact = false,
}: {
  org: StudentOrgProfile;
  compact?: boolean;
}) {
  const { name, initials } = getPresidentDisplay(org);
  return (
    <div className="flex items-center gap-2.5">
      {org.presidentPhotoUrl ? (
        <img
          src={org.presidentPhotoUrl}
          alt={`${name} — Club President`}
          className={`${
            compact ? 'h-7 w-7' : 'h-9 w-9'
          } shrink-0 rounded-[2px] border border-[#E6E2DA] object-cover`}
        />
      ) : (
        <div
          aria-hidden="true"
          className={`${
            compact ? 'h-7 w-7 text-[10px]' : 'h-9 w-9 text-[12px]'
          } flex shrink-0 items-center justify-center rounded-[2px] bg-[#142438] font-display font-medium text-[#B98256]`}
        >
          {initials}
        </div>
      )}
      <div className="min-w-0">
        <span className="block text-[10px] leading-3.5 font-semibold uppercase tracking-[0.8px] text-[#83542C]">
          Club President
        </span>
        <span className="block truncate text-[13px] leading-4.5 font-medium text-[#142438]">
          {name}
        </span>
      </div>
    </div>
  );
}

function ClubStatusBadge({ org }: { org: StudentOrgProfile }) {
  const isSelective = org.status === 'selective';
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-[2px] px-2.5 py-1 text-[11px] leading-4 font-semibold uppercase tracking-[0.8px] ${
        isSelective
          ? 'bg-[#FFEDE3] text-[#83542C]'
          : 'bg-[#DEF7E8] text-[#364B41]'
      }`}
    >
      <span
        aria-hidden="true"
        className={`h-1.5 w-1.5 rounded-full ${
          isSelective ? 'bg-[#83542C]' : 'bg-[#364B41]'
        }`}
      />
      {org.statusLabel}
    </span>
  );
}

function FeaturedClubCard({
  org,
  isSolo,
  colSpanClass,
  onSelectOrg,
}: {
  org: StudentOrgProfile;
  isSolo: boolean;
  colSpanClass: string;
  onSelectOrg: (org: StudentOrgProfile) => void;
}) {
  return (
    <article
      className={`card-lift group overflow-hidden rounded-[2px] border border-[#E6E2DA] bg-white ${colSpanClass} ${
        isSolo ? 'grid grid-cols-1 lg:grid-cols-12' : 'flex flex-col'
      }`}
    >
      <div
        className={`relative overflow-hidden bg-[#142438] ${
          isSolo ? 'aspect-[16/10] lg:col-span-5 lg:aspect-auto lg:min-h-[300px]' : 'aspect-[16/10]'
        }`}
      >
        <img
          src={org.cover}
          alt={org.name}
          className="media-zoom h-full w-full object-cover"
        />
        <div
          aria-hidden="true"
          className="absolute inset-x-0 top-0 h-20 bg-gradient-to-b from-[#142438]/55 to-transparent"
        />
        <div className="absolute top-4 left-4 flex h-10 w-10 items-center justify-center rounded-[2px] border border-[#B98256]/50 bg-[#142438]/95 font-display text-[15px] font-medium text-[#B98256]">
          {org.logo}
        </div>
        <div className="absolute top-4 right-4">
          <ClubStatusBadge org={org} />
        </div>
      </div>

      <div
        className={`flex flex-1 flex-col justify-between gap-5 p-6 md:p-8 ${
          isSolo ? 'lg:col-span-7' : ''
        }`}
      >
        <div className="flex flex-col gap-2.5">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
            <span className="text-[12px] leading-4 font-semibold uppercase tracking-[1.2px] text-[#83542C]">
              {org.category}
            </span>
            <span aria-hidden="true" className="text-[#E6E2DA]">
              /
            </span>
            <span className="inline-flex items-center gap-1 text-[12px] leading-4 font-medium text-[#667085]">
              <MapPin className="h-3.5 w-3.5 text-[#83542C]" aria-hidden="true" />
              {org.deptLabel}
            </span>
          </div>

          <h4 className="font-display text-[24px] leading-[30px] font-medium tracking-[-0.2px] text-[#142438] md:text-[28px] md:leading-[34px]">
            {org.name}
          </h4>

          <p className="text-[15px] leading-[24px] text-[#667085]">{org.description}</p>
        </div>

        <div className="space-y-4 border-t border-[#E6E2DA] pt-4">
          <ClubPresidentStrip org={org} />
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-[13px] leading-[20px] tabular-nums text-[#223146]">
              <span className="inline-flex items-center gap-1.5">
                <Users className="h-3.5 w-3.5 text-[#83542C]" aria-hidden="true" />
                {org.memberLabel}
              </span>
              {org.meetingSchedule && (
                <span className="inline-flex items-center gap-1.5 text-[#667085]">
                  <CalendarClock className="h-3.5 w-3.5 text-[#83542C]" aria-hidden="true" />
                  {org.meetingSchedule}
                </span>
              )}
            </div>

            <button
              type="button"
              onClick={() => onSelectOrg(org)}
              className="icon-nudge-group inline-flex items-center gap-1.5 text-[14px] font-medium tracking-[0.2px] text-[#142438] underline decoration-[#B98256] underline-offset-4 transition-colors hover:text-[#83542C] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B98256]"
            >
              <span>View Organization</span>
              <ArrowRight className="icon-nudge h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </div>
      </div>
    </article>
  );
}

function DirectoryClubCard({
  org,
  onSelectOrg,
}: {
  org: StudentOrgProfile;
  onSelectOrg: (org: StudentOrgProfile) => void;
}) {
  return (
    <article className="card-lift group flex flex-col overflow-hidden rounded-[2px] border border-[#E6E2DA] bg-white">
      <div className="relative aspect-[16/10] overflow-hidden bg-[#142438]">
        <img
          src={org.cover}
          alt={org.name}
          className="media-zoom h-full w-full object-cover"
        />
        <div
          aria-hidden="true"
          className="absolute inset-x-0 top-0 h-16 bg-gradient-to-b from-[#142438]/55 to-transparent"
        />
        <div className="absolute top-3 left-3 flex h-9 w-9 items-center justify-center rounded-[2px] border border-[#B98256]/50 bg-[#142438]/95 font-display text-[13px] font-medium text-[#B98256]">
          {org.logo}
        </div>
        <div className="absolute top-3 right-3">
          <ClubStatusBadge org={org} />
        </div>
      </div>

      <div className="flex flex-1 flex-col justify-between gap-4 p-5 md:p-6">
        <div className="flex flex-col gap-2">
          <span className="text-[11px] leading-4 font-semibold uppercase tracking-[1.1px] text-[#83542C]">
            {org.category} · {org.deptLabel}
          </span>
          <h4 className="font-display text-[20px] leading-[26px] font-medium tracking-[-0.1px] text-[#142438]">
            {org.name}
          </h4>
          <p className="line-clamp-2 text-[14px] leading-[22px] text-[#667085]">
            {org.description}
          </p>
        </div>

        <div className="space-y-3 border-t border-[#E6E2DA] pt-3.5">
          <ClubPresidentStrip org={org} compact />
          <div className="flex flex-wrap items-center justify-between gap-2 text-[12.5px] leading-[18px] tabular-nums text-[#667085]">
            <span className="inline-flex items-center gap-1.5 text-[#223146]">
              <Users className="h-3.5 w-3.5 text-[#83542C]" aria-hidden="true" />
              {org.memberLabel}
            </span>
            {org.meetingSchedule && (
              <span className="inline-flex items-center gap-1">
                <CalendarClock className="h-3.5 w-3.5 text-[#83542C]" aria-hidden="true" />
                {org.meetingSchedule}
              </span>
            )}
          </div>

          <div className="flex items-center justify-between pt-0.5">
            <button
              type="button"
              onClick={() => onSelectOrg(org)}
              className="icon-nudge-group inline-flex items-center gap-1.5 text-[13.5px] font-medium tracking-[0.2px] text-[#142438] underline decoration-[#B98256] underline-offset-4 transition-colors hover:text-[#83542C] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B98256]"
            >
              <span>View Organization</span>
              <ArrowRight className="icon-nudge h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>
        </div>
      </div>
    </article>
  );
}

function DirectoryClubRow({
  org,
  onSelectOrg,
}: {
  org: StudentOrgProfile;
  onSelectOrg: (org: StudentOrgProfile) => void;
}) {
  return (
    <article className="group grid grid-cols-1 items-center gap-4 py-5 md:grid-cols-12 md:gap-6">
      <div className="flex items-center gap-4 md:col-span-5">
        <div className="relative hidden h-16 w-24 shrink-0 overflow-hidden rounded-[2px] border border-[#E6E2DA] bg-[#142438] sm:block">
          <img
            src={org.cover}
            alt={org.name}
            className="media-zoom h-full w-full object-cover"
          />
        </div>
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-[11px] leading-4 font-semibold uppercase tracking-[1.1px] text-[#83542C]">
              {org.category}
            </span>
            <span className="text-[11px] text-[#667085]">· {org.deptLabel}</span>
          </div>
          <h4 className="mt-1 text-[18px] leading-[24px] font-semibold tracking-[-0.1px] text-[#142438]">
            {org.name}
          </h4>
          <div className="mt-1.5 flex flex-wrap items-center gap-3 text-[12.5px] tabular-nums text-[#667085]">
            <span className="inline-flex items-center gap-1 text-[#223146]">
              <Users className="h-3.5 w-3.5 text-[#83542C]" aria-hidden="true" />
              {org.memberLabel}
            </span>
            {org.meetingSchedule && (
              <span className="inline-flex items-center gap-1">
                <CalendarClock className="h-3.5 w-3.5 text-[#83542C]" aria-hidden="true" />
                {org.meetingSchedule}
              </span>
            )}
          </div>
        </div>
      </div>

      <div className="space-y-2 md:col-span-4">
        <p className="text-[14px] leading-[22px] text-[#667085]">{org.description}</p>
        <ClubPresidentStrip org={org} compact />
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 md:col-span-3 md:flex-col md:items-end md:justify-center">
        <ClubStatusBadge org={org} />
        <button
          type="button"
          onClick={() => onSelectOrg(org)}
          className="icon-nudge-group inline-flex items-center gap-1.5 text-[14px] font-medium tracking-[0.2px] text-[#142438] underline decoration-[#B98256] underline-offset-4 transition-colors hover:text-[#83542C] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B98256]"
        >
          <span>View Organization</span>
          <ArrowRight className="icon-nudge h-3.5 w-3.5" aria-hidden="true" />
        </button>
      </div>
    </article>
  );
}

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
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');

  const directoryMetrics = useMemo(() => {
    const openCount = allOrganizations.filter((org) => org.status === 'open').length;
    const categoryCount = new Set(allOrganizations.map((org) => org.category)).size;
    const totalMembers = allOrganizations.reduce(
      (sum, org) => sum + parseMemberCount(org.memberLabel),
      0
    );
    return {
      totalOrgs: allOrganizations.length,
      openCount,
      categoryCount,
      totalMembersLabel: `${totalMembers.toLocaleString()}+`,
    };
  }, [allOrganizations]);

  const categoryCounts = useMemo(() => {
    const counts = new Map<string, number>();
    counts.set('all', allOrganizations.length);
    for (const org of allOrganizations) {
      counts.set(org.category, (counts.get(org.category) ?? 0) + 1);
    }
    return counts;
  }, [allOrganizations]);

  const filteredOrgs = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return allOrganizations.filter((org) => {
      const matchesName =
        !q ||
        org.name.toLowerCase().includes(q) ||
        org.description.toLowerCase().includes(q) ||
        org.category.toLowerCase().includes(q) ||
        org.deptLabel.toLowerCase().includes(q) ||
        (org.meetingSchedule?.toLowerCase().includes(q) ?? false);
      const matchesCat = activeCategory === 'all' || org.category === activeCategory;
      const matchesDept = deptFilter === 'all' || org.dept === deptFilter;
      const matchesStatus = statusFilter === 'all' || org.status === statusFilter;
      return matchesName && matchesCat && matchesDept && matchesStatus;
    });
  }, [allOrganizations, searchQuery, activeCategory, deptFilter, statusFilter]);

  const hasActiveFilters =
    searchQuery.trim().length > 0 ||
    deptFilter !== 'all' ||
    statusFilter !== 'all' ||
    activeCategory !== 'all';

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
        className="relative flex min-h-[68vh] items-end overflow-hidden bg-[#142438] text-white md:min-h-[72vh]"
      >
        <img
          src={clubsHero.imageUrl}
          alt={clubsHero.imageAlt}
          className="absolute inset-0 h-full w-full object-cover"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-t from-[#142438] via-[#142438]/82 to-[#142438]/55"
        />

        <div className="relative z-10 mx-auto w-full max-w-7xl px-6 pt-32 pb-12 md:px-12 md:pb-16">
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
              className="font-display text-balance text-[36px] leading-[1.12] font-medium tracking-[-0.02em] text-white sm:text-[48px] md:text-[62px] md:leading-[68px] md:tracking-[-1px]"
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

          {/* Compact Editorial Snapshot Strip */}
          <dl className="mt-10 grid grid-cols-2 gap-4 border-t border-[#38485D] pt-6 sm:grid-cols-4 md:gap-8">
            <div>
              <dt className="text-[11px] font-semibold uppercase tracking-[1.1px] text-[#B98256]">
                Chartered Societies
              </dt>
              <dd className="font-display mt-1 text-[26px] leading-8 font-medium tabular-nums text-white">
                {directoryMetrics.totalOrgs}
              </dd>
            </div>
            <div>
              <dt className="text-[11px] font-semibold uppercase tracking-[1.1px] text-[#B98256]">
                Open Membership
              </dt>
              <dd className="font-display mt-1 text-[26px] leading-8 font-medium tabular-nums text-white">
                {directoryMetrics.openCount}
              </dd>
            </div>
            <div>
              <dt className="text-[11px] font-semibold uppercase tracking-[1.1px] text-[#B98256]">
                Interest Tracks
              </dt>
              <dd className="font-display mt-1 text-[26px] leading-8 font-medium tabular-nums text-white">
                {directoryMetrics.categoryCount}
              </dd>
            </div>
            <div>
              <dt className="text-[11px] font-semibold uppercase tracking-[1.1px] text-[#B98256]">
                Active Student Members
              </dt>
              <dd className="font-display mt-1 text-[26px] leading-8 font-medium tabular-nums text-white">
                {directoryMetrics.totalMembersLabel}
              </dd>
            </div>
          </dl>
        </div>
      </section>

      {/* B & C. Club Discovery + Directory (Warm Ivory) */}
      <section
        id="club-discovery"
        aria-labelledby="club-discovery-heading"
        className="bg-[#F4F0E8] py-16 text-[#142438] md:py-24"
      >
        <motion.div
          initial={reduceMotion ? false : 'hidden'}
          whileInView="visible"
          viewport={{ once: true, amount: 0.08 }}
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
            <div className="grid w-full grid-cols-1 gap-2.5 sm:grid-cols-3 lg:w-auto lg:min-w-[560px]">
              <div className="relative">
                <label htmlFor="club-search" className="sr-only">
                  Search clubs by name
                </label>
                <Search
                  className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[#667085]"
                  aria-hidden="true"
                />
                <input
                  id="club-search"
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search clubs by name..."
                  className="h-10 w-full rounded-[2px] border border-[#E6E2DA] bg-white pr-8 pl-9 text-[14px] text-[#142438] placeholder:text-[#667085] focus:border-[#B98256] focus:outline-none"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery('')}
                    aria-label="Clear club search"
                    className="absolute top-1/2 right-2 flex h-6 w-6 -translate-y-1/2 items-center justify-center rounded-[2px] text-[#667085] hover:text-[#142438] cursor-pointer"
                  >
                    <X className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                )}
              </div>

              <div>
                <label htmlFor="dept-filter" className="sr-only">
                  Filter by department
                </label>
                <select
                  id="dept-filter"
                  value={deptFilter}
                  onChange={(e) => setDeptFilter(e.target.value)}
                  className="h-10 w-full rounded-[2px] border border-[#E6E2DA] bg-white px-3 text-[14px] text-[#142438] focus:border-[#B98256] focus:outline-none"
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
                  className="h-10 w-full rounded-[2px] border border-[#E6E2DA] bg-white px-3 text-[14px] text-[#142438] focus:border-[#B98256] focus:outline-none"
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
            className="flex flex-wrap items-center gap-2 border-b border-[#E6E2DA] py-5"
            role="group"
            aria-label="Club category filters"
          >
            {CLUB_DIRECTORY_CATEGORIES.map((pill) => {
              const isActive = activeCategory === pill.value;
              const count = categoryCounts.get(pill.value) ?? 0;
              return (
                <button
                  key={pill.value}
                  type="button"
                  onClick={() => setActiveCategory(pill.value)}
                  aria-pressed={isActive}
                  className={`pressable inline-flex items-center gap-2 rounded-[2px] px-3.5 py-2 text-[12px] leading-4 font-semibold tracking-[0.6px] transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B98256] ${
                    isActive
                      ? 'bg-[#142438] text-white'
                      : count === 0
                        ? 'border border-[#E6E2DA] bg-white/60 text-[#667085] hover:border-[#B98256]'
                        : 'border border-[#E6E2DA] bg-white text-[#142438] hover:border-[#B98256]'
                  }`}
                >
                  <span>{pill.label}</span>
                  <span
                    aria-hidden="true"
                    className={`rounded-[2px] px-1.5 py-0.5 text-[11px] tabular-nums ${
                      isActive
                        ? 'bg-[#223146] text-[#B98256]'
                        : 'bg-[#F4F0E8] text-[#667085]'
                    }`}
                  >
                    {count}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Results Summary & View Switcher */}
          <div className="mt-6 flex flex-wrap items-center justify-between gap-4">
            <div className="flex flex-wrap items-center gap-3">
              <span className="text-[14px] leading-[22px] font-medium tabular-nums text-[#223146]">
                Showing {filteredOrgs.length} organization{filteredOrgs.length === 1 ? '' : 's'}
              </span>
              {hasActiveFilters && filteredOrgs.length > 0 && (
                <button
                  type="button"
                  onClick={resetFilters}
                  className="inline-flex items-center gap-1.5 text-[13px] font-medium text-[#83542C] hover:text-[#142438] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B98256]"
                >
                  <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Reset filters</span>
                </button>
              )}
            </div>

            <div
              role="group"
              aria-label="Directory layout view"
              className="inline-flex items-center rounded-[2px] border border-[#E6E2DA] bg-white p-0.5"
            >
              <button
                type="button"
                aria-pressed={viewMode === 'grid'}
                onClick={() => setViewMode('grid')}
                className={`inline-flex items-center gap-1.5 rounded-[2px] px-3 py-1.5 text-[12px] font-semibold tracking-[0.4px] transition-colors cursor-pointer ${
                  viewMode === 'grid'
                    ? 'bg-[#142438] text-white'
                    : 'text-[#667085] hover:text-[#142438]'
                }`}
              >
                <LayoutGrid className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Cards</span>
              </button>
              <button
                type="button"
                aria-pressed={viewMode === 'list'}
                onClick={() => setViewMode('list')}
                className={`inline-flex items-center gap-1.5 rounded-[2px] px-3 py-1.5 text-[12px] font-semibold tracking-[0.4px] transition-colors cursor-pointer ${
                  viewMode === 'list'
                    ? 'bg-[#142438] text-white'
                    : 'text-[#667085] hover:text-[#142438]'
                }`}
              >
                <List className="h-3.5 w-3.5" aria-hidden="true" />
                <span>List</span>
              </button>
            </div>
          </div>

          {/* Directory Results */}
          <div className="mt-8">
            {filteredOrgs.length === 0 ? (
              <div
                role="status"
                className="rounded-[2px] border border-[#E6E2DA] bg-white p-12 text-center"
              >
                <p className="font-display text-[22px] text-[#142438]">
                  No student organizations match your current filters.
                </p>
                <p className="mt-2 text-[14px] text-[#667085]">
                  Try clearing your search or switching category, campus, or membership status filters.
                </p>
                <button
                  type="button"
                  onClick={resetFilters}
                  className="pressable mt-5 rounded-[2px] bg-[#142438] px-5 py-2.5 text-[13px] font-medium text-white hover:bg-[#83542C] cursor-pointer"
                >
                  Reset Filters
                </button>
              </div>
            ) : (
              <>
                {featuredOrgs.length > 0 && (
                  <div className="mb-12">
                    <div className="mb-5 flex items-center justify-between">
                      <h3 className="text-[12px] leading-4 font-semibold uppercase tracking-[0.8px] text-[#83542C]">
                        Featured Organizations
                      </h3>
                      <span className="text-[12px] tabular-nums text-[#667085]">
                        {featuredOrgs.length} spotlight{featuredOrgs.length === 1 ? '' : 's'}
                      </span>
                    </div>

                    <div
                      className={`grid grid-cols-1 gap-6 ${
                        featuredOrgs.length >= 3
                          ? 'md:grid-cols-2 lg:grid-cols-3'
                          : 'lg:grid-cols-12'
                      }`}
                    >
                      {featuredOrgs.map((org) => {
                        const isSolo = featuredOrgs.length === 1;
                        const colSpanClass =
                          featuredOrgs.length >= 3
                            ? ''
                            : isSolo
                              ? 'lg:col-span-12'
                              : org.featuredCols ?? 'lg:col-span-6';
                        return (
                          <FeaturedClubCard
                            key={org.id}
                            org={org}
                            isSolo={isSolo}
                            colSpanClass={colSpanClass}
                            onSelectOrg={onSelectOrg}
                          />
                        );
                      })}
                    </div>
                  </div>
                )}

                {directoryOrgs.length > 0 && (
                  <div>
                    <div className="mb-5 flex items-center justify-between">
                      <h3 className="text-[12px] leading-4 font-semibold uppercase tracking-[0.8px] text-[#364B41]">
                        {featuredOrgs.length > 0
                          ? 'All Chartered & Directory Clubs'
                          : 'Student Organizations Directory'}
                      </h3>
                      <span className="text-[12px] tabular-nums text-[#667085]">
                        {directoryOrgs.length} organization{directoryOrgs.length === 1 ? '' : 's'}
                      </span>
                    </div>

                    {viewMode === 'grid' ? (
                      <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
                        {directoryOrgs.map((org) => (
                          <DirectoryClubCard
                            key={org.id}
                            org={org}
                            onSelectOrg={onSelectOrg}
                          />
                        ))}
                      </div>
                    ) : (
                      <div className="divide-y divide-[#E6E2DA] rounded-[2px] border border-[#E6E2DA] bg-white px-5 md:px-6">
                        {directoryOrgs.map((org) => (
                          <DirectoryClubRow
                            key={org.id}
                            org={org}
                            onSelectOrg={onSelectOrg}
                          />
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </>
            )}
          </div>
        </motion.div>
      </section>
    </>
  );
}
