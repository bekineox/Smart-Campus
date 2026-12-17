'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { AlertCircle, ArrowRight, CheckCircle2, Loader2, Mail, RotateCcw, Search } from 'lucide-react';
import { NEWS_ARTICLES, NEWS_CATEGORIES } from '../news-data';
import { mergeNewsWithCms, useUnionBlock, useUnionContent } from '../useUnionContent';

const DEFAULT_NEWS_ARCHIVE = {
  eyebrow: 'The Dispatch Archive · /news',
  headline: 'All stories & official notices.',
  subheadline: 'Get campus updates before Monday lectures.',
  body: 'Receive verified council resolutions, grant deadlines, and campus facility alerts in one concise weekly summary.',
};

interface SubscriptionFeedback {
  email: string;
  message: string;
  unsubscribeToken: string | null;
  unsubscribed?: boolean;
}

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function NewsArchiveAndAlerts() {
  const { news: liveNews } = useUnionContent();
  const archiveBlock = useUnionBlock('news', 'archive', DEFAULT_NEWS_ARCHIVE);
  const allArticles = useMemo(() => mergeNewsWithCms(NEWS_ARTICLES, liveNews), [liveNews]);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [emailInput, setEmailInput] = useState('');
  const [isSubscribing, setIsSubscribing] = useState(false);
  const [isUnsubscribing, setIsUnsubscribing] = useState(false);
  const [subscribeError, setSubscribeError] = useState<string | null>(null);
  const [subscription, setSubscription] = useState<SubscriptionFeedback | null>(null);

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

  const handleSubscribe = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubscribing) return;

    const cleaned = emailInput.trim().toLowerCase();
    if (!cleaned || !EMAIL_PATTERN.test(cleaned)) {
      setSubscribeError('Please enter a valid university or personal email address.');
      return;
    }

    setSubscribeError(null);
    setSubscription(null);
    setIsSubscribing(true);

    try {
      const res = await fetch('/api/public/union-intake', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          kind: 'newsletter-subscribe',
          email: cleaned,
          source: 'news-archive',
        }),
      });

      const payload = (await res.json().catch(() => ({}))) as {
        message?: string;
        errors?: Array<{ message?: string }>;
        email?: string;
        alreadySubscribed?: boolean;
        reactivated?: boolean;
        unsubscribeToken?: string | null;
      };

      if (!res.ok) {
        const fieldError = Array.isArray(payload.errors)
          ? payload.errors[0]?.message
          : undefined;
        throw new Error(
          fieldError || payload.message || 'Unable to subscribe right now. Please try again.',
        );
      }

      const resolvedEmail = payload.email || cleaned;
      const message = payload.alreadySubscribed
        ? `${resolvedEmail} is already subscribed to the weekly AMU Student Union Dispatch.`
        : payload.reactivated
          ? `Welcome back! Re-subscribed ${resolvedEmail} to the weekly AMU Student Union Dispatch summary.`
          : `Subscribed ${resolvedEmail} to the weekly AMU Student Union Dispatch summary.`;

      setSubscription({
        email: resolvedEmail,
        message,
        unsubscribeToken: payload.unsubscribeToken ?? null,
        unsubscribed: false,
      });
      setEmailInput('');
    } catch (err) {
      setSubscribeError(
        err instanceof Error
          ? err.message
          : 'Unable to subscribe right now. Please try again.',
      );
    } finally {
      setIsSubscribing(false);
    }
  };

  const handleUnsubscribe = async () => {
    if (!subscription?.unsubscribeToken || isUnsubscribing) return;
    setSubscribeError(null);
    setIsUnsubscribing(true);

    try {
      const res = await fetch('/api/public/newsletter/unsubscribe', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token: subscription.unsubscribeToken }),
      });

      const payload = (await res.json().catch(() => ({}))) as { message?: string };
      if (!res.ok) {
        throw new Error(payload.message || 'Unable to unsubscribe right now.');
      }

      setSubscription((prev) =>
        prev
          ? {
              ...prev,
              message: `Unsubscribed ${prev.email} from the weekly AMU Student Union Dispatch.`,
              unsubscribeToken: null,
              unsubscribed: true,
            }
          : null,
      );
    } catch (err) {
      setSubscribeError(
        err instanceof Error ? err.message : 'Unable to unsubscribe right now.',
      );
    } finally {
      setIsUnsubscribing(false);
    }
  };

  return (
    <>
      {/* SECTION C — NEWSROOM ARCHIVE (PURE WHITE) */}
      <section
        id="news-archive"
        aria-labelledby="news-archive-heading"
        className="bg-white py-16 text-[#142438] md:py-24"
      >
        <div className="mx-auto max-w-7xl px-6 md:px-12">
          <div className="flex flex-col justify-between gap-6 border-b border-[#E6E2DA] pb-8 lg:flex-row lg:items-end">
            <div className="max-w-xl">
              <span className="text-[12px] font-semibold uppercase tracking-[1.2px] text-[#364B41]">
                {archiveBlock.eyebrow}
              </span>
              <h2
                id="news-archive-heading"
                className="mt-1.5 text-[28px] leading-[34px] font-medium tracking-[-0.015em] text-[#142438] md:text-[40px] md:leading-[46px]"
              >
                {archiveBlock.headline}
              </h2>
            </div>

            <div className="relative w-full lg:w-80">
              <label htmlFor="news-search" className="sr-only">
                Search news dispatches and notices
              </label>
              <Search
                className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[#667085]"
                aria-hidden="true"
              />
              <input
                id="news-search"
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search headlines, committees..."
                className="w-full rounded-md border border-[#E6E2DA] bg-[#F4F0E8] py-2 pr-3 pl-9 text-[14px] text-[#142438] focus:border-[#B98256] focus:outline-none"
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#E6E2DA] py-5">
            <div
              className="flex flex-wrap items-center gap-1.5"
              role="group"
              aria-label="News category filters"
            >
              <button
                type="button"
                aria-pressed={selectedCategory === 'all'}
                onClick={() => setSelectedCategory('all')}
                className={`rounded-md px-3.5 py-1.5 text-[12px] font-semibold uppercase tracking-[0.6px] transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B98256] ${
                  selectedCategory === 'all'
                    ? 'bg-[#142438] text-white'
                    : 'bg-[#F4F0E8] text-[#142438] hover:bg-[#E6E2DA]'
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
                  className={`rounded-md px-3.5 py-1.5 text-[12px] font-semibold uppercase tracking-[0.6px] transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B98256] ${
                    selectedCategory === category
                      ? 'bg-[#142438] text-white'
                      : 'bg-[#F4F0E8] text-[#142438] hover:bg-[#E6E2DA]'
                  }`}
                >
                  {category}
                </button>
              ))}
            </div>

            <span className="text-[13px] text-[#667085]">
              Showing {filteredArticles.length}{' '}
              {filteredArticles.length === 1 ? 'dispatch' : 'dispatches'}
            </span>
          </div>

          {filteredArticles.length === 0 ? (
            <div
              role="status"
              className="mt-8 rounded-md border border-[#E6E2DA] bg-[#F4F0E8] px-6 py-12 text-center"
            >
              <p className="text-[22px] text-[#142438]">
                No news dispatches match your filters.
              </p>
              <button
                type="button"
                onClick={resetFilters}
                className="pressable mt-4 inline-flex items-center gap-1.5 rounded-md bg-[#142438] px-5 py-2.5 text-[13px] font-medium text-white hover:bg-[#B98256] hover:text-[#142438] cursor-pointer"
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
                  className="group flex flex-col justify-between gap-4 rounded-md border border-[#E6E2DA] bg-[#FEFCF8] p-5"
                >
                  <div>
                    <div className="mb-4 overflow-hidden rounded-md border border-[#E6E2DA]">
                      <img
                        src={article.image}
                        alt={article.imageAlt}
                        className="aspect-[16/10] w-full object-cover transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] pointer-fine:group-hover:scale-105"
                      />
                    </div>
                    <div className="flex flex-wrap items-center justify-between gap-2 text-[12px] font-semibold uppercase tracking-[0.8px]">
                      <span className="text-[#83542C]">{article.category}</span>
                      <span className="tabular-nums text-[#667085]">{article.dateLabel}</span>
                    </div>
                    <h3 className="mt-2 text-[21px] leading-[27px] font-medium text-[#142438]">
                      <Link
                        href={`/news/${article.slug}`}
                        className="transition-colors group-hover:text-[#83542C] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B98256]"
                      >
                        {article.title}
                      </Link>
                    </h3>
                    <p className="mt-2 text-[14px] leading-[22px] text-[#667085]">
                      {article.summary}
                    </p>
                  </div>

                  <div className="flex items-center justify-between border-t border-[#E6E2DA] pt-3 text-[13px]">
                    <span className="text-[#364B41]">{article.readTime}</span>
                    <Link
                      href={`/news/${article.slug}`}
                      className="icon-nudge inline-flex items-center gap-1 font-medium text-[#142438] hover:text-[#83542C]"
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
      <section className="border-t border-[#38485D] bg-[#142438] py-16 text-white md:py-24">
        <div className="mx-auto grid max-w-7xl grid-cols-1 items-start gap-12 px-6 md:px-12 lg:grid-cols-12">
          <div className="flex flex-col gap-4 lg:col-span-6">
            <span className="text-[12px] font-semibold uppercase tracking-[1.2px] text-[#B98256]">
              Weekly Student Briefing
            </span>
            <h2 className="text-balance text-[28px] leading-[34px] font-medium text-white md:text-[38px] md:leading-[44px]">
              {archiveBlock.subheadline}
            </h2>
            <p className="text-[15px] leading-[24px] text-[#F4F0E8]/80">
              {archiveBlock.body}
            </p>
          </div>

          <div className="rounded-md border border-[#38485D] bg-[#223146]/70 p-6 lg:col-span-6">
            <form onSubmit={handleSubscribe} noValidate className="flex flex-col gap-3 sm:flex-row">
              <div className="relative flex-1">
                <label htmlFor="dispatch-email" className="sr-only">
                  University email address
                </label>
                <Mail
                  className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[#F4F0E8]/60"
                  aria-hidden="true"
                />
                <input
                  id="dispatch-email"
                  type="email"
                  required
                  disabled={isSubscribing}
                  aria-invalid={Boolean(subscribeError)}
                  value={emailInput}
                  onChange={(e) => {
                    setEmailInput(e.target.value);
                    if (subscribeError) setSubscribeError(null);
                  }}
                  placeholder="student@amu.edu.et"
                  className="w-full rounded-md border border-[#38485D] bg-[#142438] py-3 pr-3 pl-9 text-[14px] text-white placeholder:text-[#F4F0E8]/55 focus:border-[#B98256] focus:outline-none disabled:opacity-60"
                />
              </div>
              <button
                type="submit"
                disabled={isSubscribing}
                className="pressable inline-flex shrink-0 items-center justify-center gap-2 rounded-md bg-[#B98256] px-6 py-3 text-[14px] font-medium text-[#142438] transition-colors hover:bg-[#83542C] hover:text-white cursor-pointer disabled:cursor-not-allowed disabled:opacity-70"
              >
                {isSubscribing && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
                <span>{isSubscribing ? 'Subscribing...' : 'Subscribe'}</span>
              </button>
            </form>

            {subscribeError && (
              <p
                role="alert"
                className="mt-3 inline-flex items-center gap-2 text-[13px] text-[#FECACA]"
              >
                <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{subscribeError}</span>
              </p>
            )}

            {subscription && (
              <div
                role="status"
                className="mt-3 flex flex-wrap items-center justify-between gap-2 text-[13px] text-[#DEF7E8]"
              >
                <span className="inline-flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>{subscription.message}</span>
                </span>
                {subscription.unsubscribeToken && !subscription.unsubscribed && (
                  <button
                    type="button"
                    disabled={isUnsubscribing}
                    onClick={handleUnsubscribe}
                    className="text-[12px] font-medium text-[#B98256] underline underline-offset-4 hover:text-white cursor-pointer disabled:opacity-60"
                  >
                    {isUnsubscribing ? 'Unsubscribing...' : 'Unsubscribe'}
                  </button>
                )}
              </div>
            )}

            <p className="mt-4 border-t border-[#38485D] pt-3 text-[13px] text-[#F4F0E8]/75">
              Club officers can submit notices for publication via the{' '}
              <Link href="/community/clubs" className="text-[#B98256] underline underline-offset-4">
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
