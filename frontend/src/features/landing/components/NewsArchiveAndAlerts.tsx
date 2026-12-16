'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { ArrowRight, CheckCircle2, Mail, RotateCcw, Search } from 'lucide-react';
import { NEWS_ARTICLES, NEWS_CATEGORIES } from '../news-data';
import { mergeNewsWithCms, useUnionBlock, useUnionContent } from '../useUnionContent';

const DEFAULT_NEWS_ARCHIVE = {
  eyebrow: 'The Dispatch Archive · /news',
  headline: 'All stories & official notices.',
  subheadline: 'Get campus updates before Monday lectures.',
  body: 'Receive verified council resolutions, grant deadlines, and campus facility alerts in one concise weekly summary.',
};

export function NewsArchiveAndAlerts() {
  const { news: liveNews } = useUnionContent();
  const archiveBlock = useUnionBlock('news', 'archive', DEFAULT_NEWS_ARCHIVE);
  const allArticles = useMemo(() => mergeNewsWithCms(NEWS_ARTICLES, liveNews), [liveNews]);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [emailInput, setEmailInput] = useState('');
  const [subscribedMsg, setSubscribedMsg] = useState<string | null>(null);

  const filteredArticles = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return allArticles.filter((article) => {
      const matchesQuery =
        !q ||
        article.title.toLowerCase().includes(q) ||
        article.summary.toLowerCase().includes(q) ||
        article.authorUnit.toLowerCase().includes(q);
      const matchesCategory = selectedCategory === 'all' || article.category === selectedCategory;
      return matchesQuery && matchesCategory;
    });
  }, [allArticles, searchQuery, selectedCategory]);

  const resetFilters = () => {
    setSearchQuery('');
    setSelectedCategory('all');
  };

  const handleSubscribe = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = emailInput.trim();
    if (!cleaned) return;
    setSubscribedMsg(
      `Subscribed ${cleaned} to the weekly AMU Student Union Dispatch summary.`
    );
    setEmailInput('');
  };

  return (
    <>
      {/* SECTION C — NEWSROOM ARCHIVE (PURE WHITE) */}
      <section
        id="news-archive"
        aria-labelledby="news-archive-heading"
        className="border-t border-border bg-card py-16 text-foreground md:py-24"
      >
        <div className="mx-auto max-w-7xl px-6 md:px-12">
          <div className="flex flex-col justify-between gap-6 border-b border-border pb-8 lg:flex-row lg:items-end">
            <div className="max-w-xl">
              <span className="text-[12px] font-semibold uppercase tracking-[1.2px] text-[var(--accent-signal-foreground)]">
                {archiveBlock.eyebrow}
              </span>
              <h2
                id="news-archive-heading"
                className="mt-1.5 text-[28px] leading-[34px] font-medium tracking-[-0.015em] text-foreground md:text-[40px] md:leading-[46px]"
              >
                {archiveBlock.headline}
              </h2>
            </div>

            <div className="relative w-full lg:w-80">
              <label htmlFor="news-search" className="sr-only">
                Search news dispatches and notices
              </label>
              <Search
                className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-muted-foreground"
                aria-hidden="true"
              />
              <input
                id="news-search"
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search headlines, committees..."
                className="w-full rounded-md border border-border bg-background py-2 pr-3 pl-9 text-[14px] text-foreground focus:border-[var(--accent-signal)] focus:outline-none"
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-border py-5">
            <div
              className="flex flex-wrap items-center gap-1.5"
              role="group"
              aria-label="News category filters"
            >
              <button
                type="button"
                aria-pressed={selectedCategory === 'all'}
                onClick={() => setSelectedCategory('all')}
                className={`rounded-md px-3.5 py-1.5 text-[12px] font-semibold uppercase tracking-[0.6px] transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-signal)] ${
                  selectedCategory === 'all'
                    ? 'bg-[#09090D] text-white'
                    : 'bg-background text-foreground hover:bg-[#E4E4E7]'
                }`}
              >
                All Dispatches
              </button>
              {NEWS_CATEGORIES.map((category) => (
                <button
                  key={category}
                  type="button"
                  aria-pressed={selectedCategory === category}
                  onClick={() => setSelectedCategory(category)}
                  className={`rounded-md px-3.5 py-1.5 text-[12px] font-semibold uppercase tracking-[0.6px] transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-signal)] ${
                    selectedCategory === category
                      ? 'bg-[#09090D] text-white'
                      : 'bg-background text-foreground hover:bg-[#E4E4E7]'
                  }`}
                >
                  {category}
                </button>
              ))}
            </div>

            <span className="text-[13px] text-muted-foreground">
              Showing {filteredArticles.length}{' '}
              {filteredArticles.length === 1 ? 'dispatch' : 'dispatches'}
            </span>
          </div>

          {filteredArticles.length === 0 ? (
            <div
              role="status"
              className="mt-8 rounded-md border border-border bg-background px-6 py-12 text-center"
            >
              <p className="text-[22px] text-foreground">
                No news dispatches match your filters.
              </p>
              <button
                type="button"
                onClick={resetFilters}
                className="pressable mt-4 inline-flex items-center gap-1.5 rounded-md bg-primary px-5 py-2.5 text-[13px] font-medium text-primary-foreground hover:bg-primary hover:text-primary-foreground cursor-pointer"
              >
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Show All Dispatches</span>
              </button>
            </div>
          ) : (
            <div className="mt-10 grid grid-cols-1 gap-8 md:grid-cols-2 lg:grid-cols-3">
              {filteredArticles.map((article) => (
                <article
                  key={article.slug}
                  className="group flex flex-col justify-between gap-4 rounded-md border border-border bg-card p-5"
                >
                  <div>
                    <div className="mb-4 overflow-hidden rounded-md border border-border">
                      <img
                        src={article.image}
                        alt={article.imageAlt}
                        className="aspect-[16/10] w-full object-cover transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] pointer-fine:group-hover:scale-105"
                      />
                    </div>
                    <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-semibold uppercase tracking-[0.8px]">
                      <span className="text-[var(--accent-signal-foreground)]">{article.category}</span>
                      <span className="tabular-nums text-muted-foreground">{article.dateLabel}</span>
                    </div>
                    <h3 className="mt-2 text-[21px] leading-[27px] font-medium text-foreground">
                      <Link
                        href={`/news/${article.slug}`}
                        className="transition-colors group-hover:text-[var(--accent-signal-foreground)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-signal)]"
                      >
                        {article.title}
                      </Link>
                    </h3>
                    <p className="mt-2 text-[14px] leading-[22px] text-muted-foreground">
                      {article.summary}
                    </p>
                  </div>

                  <div className="flex items-center justify-between border-t border-border pt-3 text-[13px]">
                    <span className="text-[var(--accent-signal-foreground)]">{article.readTime}</span>
                    <Link
                      href={`/news/${article.slug}`}
                      className="icon-nudge inline-flex items-center gap-1 font-medium text-foreground hover:text-[var(--accent-signal-foreground)]"
                    >
                      <span>Read story</span>
                      <ArrowRight className="h-3.5 w-3.5 transition-transform" aria-hidden="true" />
                    </Link>
                  </div>
                </article>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* SECTION D — DISPATCH ALERTS & EDITORIAL DESK (MIDNIGHT INK) */}
      <section className="border-t border-white/10 bg-[#09090D] py-16 text-white md:py-24">
        <div className="mx-auto grid max-w-7xl grid-cols-1 items-start gap-12 px-6 md:px-12 lg:grid-cols-12">
          <div className="flex flex-col gap-4 lg:col-span-6">
            <span className="text-[12px] font-semibold uppercase tracking-[1.2px] text-[var(--accent-signal)]">
              Weekly Student Briefing
            </span>
            <h2 className="text-balance text-[28px] leading-[34px] font-medium text-white md:text-[38px] md:leading-[44px]">
              {archiveBlock.subheadline}
            </h2>
            <p className="text-[15px] leading-[24px] text-zinc-300">
              {archiveBlock.body}
            </p>
          </div>

          <div className="rounded-md border border-white/10 bg-[#111116] p-6 lg:col-span-6">
            <form onSubmit={handleSubscribe} className="flex flex-col gap-3 sm:flex-row">
              <div className="relative flex-1">
                <label htmlFor="dispatch-email" className="sr-only">
                  University email address
                </label>
                <Mail
                  className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-zinc-300"
                  aria-hidden="true"
                />
                <input
                  id="dispatch-email"
                  type="email"
                  required
                  value={emailInput}
                  onChange={(e) => setEmailInput(e.target.value)}
                  placeholder="student@amu.edu.et"
                  className="w-full rounded-md border border-white/10 bg-[#09090D] py-3 pr-3 pl-9 text-[14px] text-white placeholder:text-zinc-300 focus:border-[var(--accent-signal)] focus:outline-none"
                />
              </div>
              <button
                type="submit"
                className="pressable shrink-0 rounded-md bg-primary px-6 py-3 text-[14px] font-medium text-primary-foreground transition-colors hover:bg-[var(--primary-hover)] cursor-pointer"
              >
                Subscribe
              </button>
            </form>

            {subscribedMsg && (
              <p
                role="status"
                className="mt-3 inline-flex items-center gap-2 text-[13px] text-[#DEF7E8]"
              >
                <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{subscribedMsg}</span>
              </p>
            )}

            <p className="mt-4 border-t border-white/10 pt-3 text-[13px] text-zinc-300">
              Club officers can submit notices for publication via the{' '}
              <Link href="/community/clubs" className="text-[var(--accent-signal)] underline underline-offset-4">
                Clubs &amp; Organizations Desk
              </Link>
              .
            </p>
          </div>
        </div>
      </section>
    </>
  );
}
