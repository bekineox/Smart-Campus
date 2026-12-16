'use client';

import React, { useMemo, useState } from 'react';
import { RotateCcw, Search } from 'lucide-react';
import {
  CAMPUS_ACTIVITIES,
  PAST_ARCHIVE_ITEMS,
  type PastArchiveCategory,
  type PastArchiveItem,
} from '../activities-data';
import { mergeActivitiesWithCms, useUnionBlock, useUnionContent } from '../useUnionContent';

const DEFAULT_PAST_ARCHIVE = {
  eyebrow: 'Activity Archive · /activities/past',
  headline: 'Archive of campus life',
};

const CATEGORIES: readonly ('all' | PastArchiveCategory)[] = [
  'all',
  'Cultural',
  'Innovation',
  'Sports',
  'Volunteering',
] as const;

function mapActivityCategoryToArchive(category: string): PastArchiveCategory {
  const lower = category.toLowerCase();
  if (lower.includes('sport')) return 'Sports';
  if (lower.includes('volunteer')) return 'Volunteering';
  if (
    lower.includes('tech') ||
    lower.includes('innov') ||
    lower.includes('workshop') ||
    lower.includes('competi')
  ) {
    return 'Innovation';
  }
  return 'Cultural';
}

function extractArchiveYear(dateLabel: string): string {
  const match = dateLabel.match(/\b(20\d{2})\b/);
  return match ? match[1] : '2026';
}

export function PastActivitiesArchiveSection() {
  const { activities: liveActivities } = useUnionContent();
  const archiveBlock = useUnionBlock('activities-past', 'archive', DEFAULT_PAST_ARCHIVE);
  const [searchQuery, setSearchQuery] = useState('');
  const [yearFilter, setYearFilter] = useState<string>('all');
  const [categoryFilter, setCategoryFilter] = useState<'all' | PastArchiveCategory>('all');

  const allArchiveItems = useMemo<PastArchiveItem[]>(() => {
    const mergedActivities = mergeActivitiesWithCms(CAMPUS_ACTIVITIES, liveActivities);
    const livePast: PastArchiveItem[] = mergedActivities
      .filter((item) => item.timeframe === 'past')
      .map((item) => ({
        id: item.slug,
        title: item.title,
        year: extractArchiveYear(item.dateLabel),
        dateLabel: item.dateLabel,
        category: mapActivityCategoryToArchive(item.category),
        summary: item.summary,
        image: item.image,
        imageAlt: item.imageAlt,
      }));

    const seenTitles = new Set(livePast.map((item) => item.title.toLowerCase()));
    return [
      ...livePast,
      ...PAST_ARCHIVE_ITEMS.filter((item) => !seenTitles.has(item.title.toLowerCase())),
    ];
  }, [liveActivities]);

  const years = useMemo(() => {
    const unique = new Set<string>(['2026', '2025']);
    for (const item of allArchiveItems) {
      unique.add(item.year);
    }
    return ['all', ...Array.from(unique).sort((a, b) => b.localeCompare(a))];
  }, [allArchiveItems]);

  const filteredItems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return allArchiveItems.filter((item) => {
      const matchesQuery =
        !q ||
        item.title.toLowerCase().includes(q) ||
        item.summary.toLowerCase().includes(q);
      const matchesYear = yearFilter === 'all' || item.year === yearFilter;
      const matchesCategory = categoryFilter === 'all' || item.category === categoryFilter;
      return matchesQuery && matchesYear && matchesCategory;
    });
  }, [allArchiveItems, searchQuery, yearFilter, categoryFilter]);

  const resetFilters = () => {
    setSearchQuery('');
    setYearFilter('all');
    setCategoryFilter('all');
  };

  return (
    <section
      aria-labelledby="past-archive-heading"
      className="bg-[#F4F0E8] py-16 text-[#142438] md:py-24"
    >
      <div className="mx-auto max-w-7xl px-6 md:px-12">
        <div className="flex flex-col justify-between gap-6 border-b border-[#E6E2DA] pb-8 lg:flex-row lg:items-end">
          <div>
            <span className="text-[12px] font-semibold uppercase tracking-[1.2px] text-[#83542C]">
              {archiveBlock.eyebrow}
            </span>
            <h2
              id="past-archive-heading"
              className="mt-1 text-[28px] leading-[34px] font-medium tracking-[-0.015em] text-[#142438] md:text-[40px] md:leading-[46px]"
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
                className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[#667085]"
                aria-hidden="true"
              />
              <input
                id="arch-search"
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search past events..."
                className="w-full rounded-md border border-[#E6E2DA] bg-white py-2 pr-3 pl-9 text-[14px] text-[#142438] focus:border-[#B98256] focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="arch-year" className="sr-only">
                Filter archive by year
              </label>
              <select
                id="arch-year"
                value={yearFilter}
                onChange={(e) => setYearFilter(e.target.value)}
                className="w-full rounded-md border border-[#E6E2DA] bg-white px-3 py-2 text-[14px] text-[#142438] focus:border-[#B98256] focus:outline-none"
              >
                {years.map((y) => (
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
                className="w-full rounded-md border border-[#E6E2DA] bg-white px-3 py-2 text-[14px] text-[#142438] focus:border-[#B98256] focus:outline-none"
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

        <div className="mt-5 flex items-center justify-between text-[13px] text-[#667085]">
          <span>
            Showing {filteredItems.length} past{' '}
            {filteredItems.length === 1 ? 'activity' : 'activities'}
          </span>
          {(searchQuery || yearFilter !== 'all' || categoryFilter !== 'all') && (
            <button
              type="button"
              onClick={resetFilters}
              className="inline-flex items-center gap-1 font-medium text-[#83542C] hover:text-[#142438] cursor-pointer"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Reset filters</span>
            </button>
          )}
        </div>

        {filteredItems.length === 0 ? (
          <div
            role="status"
            className="mt-8 rounded-md border border-[#E6E2DA] bg-white px-6 py-12 text-center"
          >
            <p className="text-[22px] text-[#142438]">
              No past highlights match your filters.
            </p>
            <button
              type="button"
              onClick={resetFilters}
              className="pressable mt-4 inline-flex rounded-md bg-[#142438] px-5 py-2.5 text-[13px] font-medium text-white hover:bg-[#B98256] hover:text-[#142438] cursor-pointer"
            >
              Show All Past Activities
            </button>
          </div>
        ) : (
          <div className="mt-8 grid grid-cols-1 gap-8 md:grid-cols-2 lg:grid-cols-3">
            {filteredItems.map((item) => (
              <article
                key={item.id}
                className="group flex flex-col overflow-hidden rounded-md border border-[#E6E2DA] bg-white"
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
                      item.category === 'Innovation' ? 'text-[#364B41]' : 'text-[#83542C]'
                    }`}
                  >
                    {item.category} · {item.dateLabel}
                  </span>
                  <h3 className="text-[22px] leading-[28px] font-medium text-[#142438]">
                    {item.title}
                  </h3>
                  <p className="mt-1 text-[14px] leading-[22px] text-[#667085]">{item.summary}</p>
                </div>
              </article>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
