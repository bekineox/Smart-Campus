'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { ArrowRight, CalendarDays, RotateCcw, Search } from 'lucide-react';
import {
  ACTIVITY_CATEGORIES,
  ActivityStatus,
  CAMPUS_ACTIVITIES,
  CampusActivityItem,
} from '../activities-data';
import { mergeActivitiesWithCms, useUnionBlock, useUnionContent } from '../useUnionContent';

const DEFAULT_ACTIVITIES_DIRECTORY = {
  eyebrow: 'Discover Activities · /activities',
  headline: 'Find something happening.',
};

function getStatusBadgeClasses(status: ActivityStatus): string {
  switch (status) {
    case 'Registration Open':
      return 'bg-[#DEF7E8] text-[var(--accent-signal-foreground)]';
    case 'Fully Booked':
      return 'bg-[#FFEDE3] text-[var(--accent-signal-foreground)]';
    case 'Coming Soon':
      return 'bg-background text-[var(--accent-signal-foreground)]';
    case 'Registration Closed':
      return 'bg-background text-muted-foreground';
    case 'Cancelled':
      return 'bg-[#FFEDE3] text-[#BA1A1A]';
  }
}

export function ActivitiesDirectorySection() {
  const { activities: liveActivities } = useUnionContent();
  const dirBlock = useUnionBlock('activities', 'directory', DEFAULT_ACTIVITIES_DIRECTORY);
  const [searchQuery, setSearchQuery] = useState('');
  const [timeframe, setTimeframe] = useState<'upcoming' | 'all' | 'past'>('upcoming');
  const [dateRange, setDateRange] = useState<'all' | 'this-week' | 'this-month' | 'next-month'>('all');
  const [activeCategory, setActiveCategory] = useState<string>('all');

  const directoryPool = useMemo(
    () => mergeActivitiesWithCms(CAMPUS_ACTIVITIES, liveActivities).filter((item) => !item.featured),
    [liveActivities]
  );

  const filteredItems = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    return directoryPool.filter((item) => {
      const matchesQuery =
        !query ||
        item.title.toLowerCase().includes(query) ||
        item.summary.toLowerCase().includes(query) ||
        item.venue.toLowerCase().includes(query);
      const matchesTimeframe = timeframe === 'all' || item.timeframe === timeframe;
      const matchesRange = dateRange === 'all' || item.dateRangeBucket === dateRange;
      const matchesCategory = activeCategory === 'all' || item.category === activeCategory;
      return matchesQuery && matchesTimeframe && matchesRange && matchesCategory;
    });
  }, [directoryPool, searchQuery, timeframe, dateRange, activeCategory]);

  const rowEvents = filteredItems.filter((item) => item.displayMode !== 'compact');
  const compactEvents = filteredItems.filter((item) => item.displayMode === 'compact');

  const resetFilters = () => {
    setSearchQuery('');
    setTimeframe('all');
    setDateRange('all');
    setActiveCategory('all');
  };

  return (
    <section
      id="discover-activities"
      aria-labelledby="discover-activities-heading"
      className="border-t border-border bg-card py-16 text-foreground md:py-24"
    >
      <div className="mx-auto max-w-7xl px-6 md:px-12">
        {/* Heading & Controls */}
        <div className="flex flex-col justify-between gap-6 border-b border-border pb-8 lg:flex-row lg:items-end">
          <div className="flex max-w-xl flex-col gap-1.5">
            <span className="text-[12px] font-semibold uppercase tracking-[1.2px] text-[var(--accent-signal-foreground)]">
              {dirBlock.eyebrow}
            </span>
            <h2
              id="discover-activities-heading"
              className="text-balance text-[28px] leading-[34px] font-medium tracking-[-0.015em] text-foreground md:text-[40px] md:leading-[46px]"
            >
              {dirBlock.headline}
            </h2>
          </div>

          <div className="grid w-full grid-cols-1 gap-2.5 sm:grid-cols-3 lg:w-auto">
            <div className="relative">
              <label htmlFor="event-search" className="sr-only">
                Search by event name
              </label>
              <Search
                className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-muted-foreground"
                aria-hidden="true"
              />
              <input
                id="event-search"
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search event name..."
                className="w-full rounded-md border border-border bg-background py-2 pr-3 pl-9 text-[14px] text-foreground placeholder:text-muted-foreground/70 focus:border-[var(--accent-signal)] focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="event-timeframe" className="sr-only">
                Filter upcoming or past
              </label>
              <select
                id="event-timeframe"
                value={timeframe}
                onChange={(e) => setTimeframe(e.target.value as 'upcoming' | 'all' | 'past')}
                className="w-full rounded-md border border-border bg-background px-3 py-2 text-[14px] text-foreground focus:border-[var(--accent-signal)] focus:outline-none"
              >
                <option value="upcoming">Upcoming Events</option>
                <option value="all">All Timeframes</option>
                <option value="past">Past Events</option>
              </select>
            </div>

            <div>
              <label htmlFor="event-date-filter" className="sr-only">
                Filter by date range
              </label>
              <select
                id="event-date-filter"
                value={dateRange}
                onChange={(e) =>
                  setDateRange(e.target.value as 'all' | 'this-week' | 'this-month' | 'next-month')
                }
                className="w-full rounded-md border border-border bg-background px-3 py-2 text-[14px] text-foreground focus:border-[var(--accent-signal)] focus:outline-none"
              >
                <option value="all">Any Date</option>
                <option value="this-week">This Week</option>
                <option value="this-month">This Month</option>
                <option value="next-month">Next Month</option>
              </select>
            </div>
          </div>
        </div>

        {/* Category Filter Pills & Calendar Switch */}
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-border py-5">
          <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Event category filters">
            <button
              type="button"
              aria-pressed={activeCategory === 'all'}
              onClick={() => setActiveCategory('all')}
              className={`rounded-md px-3.5 py-1.5 text-[12px] font-semibold uppercase tracking-[0.6px] transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-signal)] ${
                activeCategory === 'all'
                  ? 'bg-[#09090D] text-white'
                  : 'bg-background text-foreground hover:bg-[#E4E4E7]'
              }`}
            >
              All Activities
            </button>
            {ACTIVITY_CATEGORIES.map((category) => {
              const selected = activeCategory === category;
              return (
                <button
                  key={category}
                  type="button"
                  aria-pressed={selected}
                  onClick={() => setActiveCategory(category)}
                  className={`rounded-md px-3.5 py-1.5 text-[12px] font-semibold uppercase tracking-[0.6px] transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-signal)] ${
                    selected
                      ? 'bg-[#09090D] text-white'
                      : 'bg-background text-foreground hover:bg-[#E4E4E7]'
                  }`}
                >
                  {category}
                </button>
              );
            })}
          </div>

          <a
            href="#event-calendar"
            className="inline-flex shrink-0 items-center gap-1.5 text-[12px] font-semibold uppercase tracking-[0.8px] text-[var(--accent-signal-foreground)] hover:underline"
          >
            <CalendarDays className="h-4 w-4" aria-hidden="true" />
            <span>Calendar View</span>
          </a>
        </div>

        {/* Results Count */}
        <div className="mt-6 flex items-center justify-between text-[13px] text-muted-foreground">
          <span>
            Showing {filteredItems.length} {filteredItems.length === 1 ? 'activity' : 'activities'}
          </span>
          {(searchQuery || activeCategory !== 'all' || timeframe !== 'upcoming' || dateRange !== 'all') && (
            <button
              type="button"
              onClick={resetFilters}
              className="inline-flex items-center gap-1 font-medium text-[var(--accent-signal-foreground)] hover:text-foreground cursor-pointer"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Reset filters</span>
            </button>
          )}
        </div>

        {/* Editorial Listings */}
        {filteredItems.length === 0 ? (
          <div
            role="status"
            className="mt-8 rounded-md border border-border bg-background px-6 py-12 text-center"
          >
            <p className="text-[22px] text-foreground">
              No activities match your current filters.
            </p>
            <p className="mt-2 text-[14px] text-muted-foreground">
              Try clearing your search or switching to All Timeframes to view both upcoming and archived events.
            </p>
            <button
              type="button"
              onClick={resetFilters}
              className="pressable mt-5 inline-flex items-center gap-2 rounded-md bg-primary px-5 py-2.5 text-[13px] font-medium text-primary-foreground hover:bg-primary hover:text-primary-foreground cursor-pointer"
            >
              Show All Activities
            </button>
          </div>
        ) : (
          <div className="mt-8 flex flex-col gap-8">
            {rowEvents.map((event) => (
              <FeaturedActivityRow key={event.slug} event={event} />
            ))}

            {compactEvents.length > 0 && (
              <div className="divide-y divide-border border-b border-border">
                {compactEvents.map((event) => (
                  <CompactActivityRow key={event.slug} event={event} />
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </section>
  );
}

function FeaturedActivityRow({ event }: { event: CampusActivityItem }) {
  return (
    <article className="group grid grid-cols-1 items-center gap-8 border-b border-border pb-8 lg:grid-cols-12">
      <div className="overflow-hidden rounded-md lg:col-span-5">
        <img
          src={event.image}
          alt={event.imageAlt}
          className="aspect-[16/9] w-full object-cover transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] pointer-fine:group-hover:scale-105"
        />
      </div>

      <div className="flex flex-col gap-2.5 lg:col-span-7">
        <div className="flex flex-wrap items-center gap-3">
          <span className="text-[12px] font-semibold uppercase tracking-[1px] text-[var(--accent-signal-foreground)]">
            {event.category}
          </span>
          <span
            className={`rounded-md px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-[0.8px] ${getStatusBadgeClasses(event.status)}`}
          >
            {event.status}
          </span>
          <span className="text-[14px] tabular-nums text-muted-foreground">
            {event.dateLabel} · {event.timeLabel.split('–')[0].trim()} · {event.venue}
          </span>
        </div>

        <h3 className="text-[24px] leading-[30px] font-medium tracking-[-0.01em] text-foreground md:text-[32px] md:leading-[38px]">
          {event.title}
        </h3>

        <p className="max-w-prose text-[16px] leading-[26px] text-muted-foreground">{event.summary}</p>

        <div className="pt-1">
          <Link
            href={`/activities/${event.slug}`}
            className="icon-nudge inline-flex items-center gap-1.5 text-[14px] font-medium text-foreground underline decoration-[#3B82F6] underline-offset-4 transition-colors hover:text-[var(--accent-signal-foreground)]"
          >
            <span>View Details</span>
            <ArrowRight className="h-4 w-4 transition-transform" aria-hidden="true" />
          </Link>
        </div>
      </div>
    </article>
  );
}

function CompactActivityRow({ event }: { event: CampusActivityItem }) {
  return (
    <article className="grid grid-cols-1 items-center gap-4 py-6 md:grid-cols-12">
      <div className="overflow-hidden rounded-md md:col-span-2">
        <img
          src={event.image}
          alt={event.imageAlt}
          className="aspect-[4/3] w-full object-cover"
        />
      </div>

      <div className="md:col-span-5">
        <div className="mb-1 flex flex-wrap items-center gap-2">
          <span className="text-[11px] font-semibold uppercase tracking-[1px] text-[var(--accent-signal-foreground)]">
            {event.category}
          </span>
          <span
            className={`rounded-md px-2 py-0.5 text-[11px] font-semibold uppercase tracking-[0.8px] ${getStatusBadgeClasses(event.status)}`}
          >
            {event.status}
          </span>
        </div>
        <h3 className="text-[18px] leading-[26px] font-semibold text-foreground">{event.title}</h3>
      </div>

      <p className="text-[14px] tabular-nums text-muted-foreground md:col-span-3">
        {event.dateLabel} · {event.timeLabel.split('–')[0].trim()} · {event.venue}
      </p>

      <div className="md:col-span-2 md:text-right">
        <Link
          href={`/activities/${event.slug}`}
          className="text-[14px] font-medium text-foreground underline decoration-[#3B82F6] underline-offset-4 transition-colors hover:text-[var(--accent-signal-foreground)]"
        >
          View Details
        </Link>
      </div>
    </article>
  );
}
