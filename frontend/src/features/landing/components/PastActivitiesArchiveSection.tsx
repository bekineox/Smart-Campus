'use client';

import React, { useMemo, useState } from 'react';
import { RotateCcw, Search } from 'lucide-react';
import { PAST_ARCHIVE_ITEMS, PastArchiveCategory } from '../activities-data';
import { useUnionBlock } from '../useUnionContent';

const DEFAULT_PAST_ARCHIVE = {
  eyebrow: 'Activity Archive · /activities/past',
  headline: 'Archive of campus life',
};

const YEARS = ['all', '2026', '2025'] as const;
const CATEGORIES: readonly ('all' | PastArchiveCategory)[] = [
  'all',
  'Cultural',
  'Innovation',
  'Sports',
  'Volunteering',
] as const;

export function PastActivitiesArchiveSection() {
  const archiveBlock = useUnionBlock('activities-past', 'archive', DEFAULT_PAST_ARCHIVE);
  const [searchQuery, setSearchQuery] = useState('');
  const [yearFilter, setYearFilter] = useState<'all' | '2026' | '2025'>('all');
  const [categoryFilter, setCategoryFilter] = useState<'all' | PastArchiveCategory>('all');

  const filteredItems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return PAST_ARCHIVE_ITEMS.filter((item) => {
      const matchesQuery =
        !q ||
        item.title.toLowerCase().includes(q) ||
        item.summary.toLowerCase().includes(q);
      const matchesYear = yearFilter === 'all' || item.year === yearFilter;
      const matchesCategory = categoryFilter === 'all' || item.category === categoryFilter;
      return matchesQuery && matchesYear && matchesCategory;
    });
  }, [searchQuery, yearFilter, categoryFilter]);

  const resetFilters = () => {
    setSearchQuery('');
    setYearFilter('all');
    setCategoryFilter('all');
  };

  return (
    <section
      aria-labelledby="past-archive-heading"
      className="bg-background py-16 text-foreground md:py-24"
    >
      <div className="mx-auto max-w-7xl px-6 md:px-12">
        <div className="flex flex-col justify-between gap-6 border-b border-border pb-8 lg:flex-row lg:items-end">
          <div>
            <span className="text-[12px] font-semibold uppercase tracking-[1.2px] text-[var(--accent-signal-foreground)]">
              {archiveBlock.eyebrow}
            </span>
            <h2
              id="past-archive-heading"
              className="mt-1 text-[28px] leading-[34px] font-medium tracking-[-0.015em] text-foreground md:text-[40px] md:leading-[46px]"
            >
              {archiveBlock.headline}
            </h2>
          </div>

          <div className="grid w-full grid-cols-1 gap-2.5 sm:grid-cols-3 lg:w-auto">
            <div className="relative">
              <label htmlFor="arch-search" className="sr-only">
                Search past events
              </label>
              <Search
                className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-muted-foreground"
                aria-hidden="true"
              />
              <input
                id="arch-search"
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search past events..."
                className="w-full rounded-md border border-border bg-white py-2 pr-3 pl-9 text-[14px] text-foreground focus:border-[var(--accent-signal)] focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="arch-year" className="sr-only">
                Filter archive by year
              </label>
              <select
                id="arch-year"
                value={yearFilter}
                onChange={(e) => setYearFilter(e.target.value as 'all' | '2026' | '2025')}
                className="w-full rounded-md border border-border bg-white px-3 py-2 text-[14px] text-foreground focus:border-[var(--accent-signal)] focus:outline-none"
              >
                {YEARS.map((y) => (
                  <option key={y} value={y}>
                    {y === 'all' ? 'All Years' : y}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="arch-cat" className="sr-only">
                Filter archive by category
              </label>
              <select
                id="arch-cat"
                value={categoryFilter}
                onChange={(e) =>
                  setCategoryFilter(e.target.value as 'all' | PastArchiveCategory)
                }
                className="w-full rounded-md border border-border bg-white px-3 py-2 text-[14px] text-foreground focus:border-[var(--accent-signal)] focus:outline-none"
              >
                {CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat === 'all' ? 'All Categories' : cat}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>

        <div className="mt-5 flex items-center justify-between text-[13px] text-muted-foreground">
          <span>
            Showing {filteredItems.length} past{' '}
            {filteredItems.length === 1 ? 'activity' : 'activities'}
          </span>
          {(searchQuery || yearFilter !== 'all' || categoryFilter !== 'all') && (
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

        {filteredItems.length === 0 ? (
          <div
            role="status"
            className="mt-8 rounded-md border border-border bg-white px-6 py-12 text-center"
          >
            <p className="text-[22px] text-foreground">
              No past highlights match your filters.
            </p>
            <button
              type="button"
              onClick={resetFilters}
              className="pressable mt-4 inline-flex rounded-md bg-primary px-5 py-2.5 text-[13px] font-medium text-primary-foreground hover:bg-primary hover:text-primary-foreground cursor-pointer"
            >
              Show All Past Activities
            </button>
          </div>
        ) : (
          <div className="mt-8 grid grid-cols-1 gap-8 md:grid-cols-2 lg:grid-cols-3">
            {filteredItems.map((item) => (
              <article
                key={item.id}
                className="group flex flex-col overflow-hidden rounded-md border border-border bg-white"
              >
                <div className="overflow-hidden">
                  <img
                    src={item.image}
                    alt={item.imageAlt}
                    className="aspect-[4/3] w-full object-cover transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] pointer-fine:group-hover:scale-105"
                  />
                </div>
                <div className="flex flex-1 flex-col gap-1.5 p-6">
                  <span
                    className={`text-[12px] font-semibold uppercase tracking-[1px] ${
                      item.category === 'Innovation' ? 'text-[var(--accent-signal-foreground)]' : 'text-[var(--accent-signal-foreground)]'
                    }`}
                  >
                    {item.category} · {item.dateLabel}
                  </span>
                  <h3 className="text-[22px] leading-[28px] font-medium text-foreground">
                    {item.title}
                  </h3>
                  <p className="mt-1 text-[14px] leading-[22px] text-muted-foreground">{item.summary}</p>
                </div>
              </article>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
