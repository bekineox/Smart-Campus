'use client';

import React from 'react';
import Link from 'next/link';
import { MotionConfig } from 'framer-motion';
import { ArrowLeft, CheckCircle2, Clock } from 'lucide-react';
import { LandingHeader } from './components/LandingHeader';
import { LandingFooter } from './components/LandingFooter';
import { getNewsArticleBySlug, NEWS_ARTICLES } from './news-data';
import { mergeNewsWithCms, UnionContentProvider, useUnionContent } from './useUnionContent';

function NewsArticleBody({ slug }: { slug: string }) {
  const { news: liveNews } = useUnionContent();
  const merged = mergeNewsWithCms(NEWS_ARTICLES, liveNews);
  const article = merged.find((item) => item.slug === slug) ?? getNewsArticleBySlug(slug);
  const related = merged.filter((item) => item.slug !== article.slug).slice(0, 2);

  return (
    <>
      <section className="relative flex min-h-[62vh] items-end overflow-hidden bg-[#09090D] text-white">
        <div className="pointer-events-none absolute inset-0 overflow-hidden">
          <img
            src={article.image}
            alt={article.imageAlt}
            className="h-full w-full object-cover opacity-55"
          />
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-gradient-to-t from-[#09090D] via-[#111116]/85 to-[#09090D]/55"
          />
        </div>

        <div className="relative z-10 mx-auto w-full max-w-5xl px-6 pt-32 pb-14 md:px-12">
          <nav
            aria-label="Breadcrumb"
            className="mb-4 flex flex-wrap items-center gap-2 text-[12px] font-semibold uppercase tracking-[1.2px]"
          >
            <Link href="/" className="text-zinc-300 hover:text-[#93C5FD]">
              Home
            </Link>
            <span aria-hidden="true" className="text-[#93C5FD]">
              /
            </span>
            <Link href="/news" className="text-zinc-300 hover:text-[#93C5FD]">
              News
            </Link>
            <span aria-hidden="true" className="text-[#93C5FD]">
              /
            </span>
            <span className="text-[#93C5FD]">{article.category}</span>
          </nav>

          <h1 className="text-balance text-[32px] leading-[1.14] font-medium text-white md:text-[48px] md:leading-[54px]">
            {article.title}
          </h1>

          <div className="mt-5 flex flex-wrap items-center gap-4 text-[13px] text-zinc-300">
            <span className="font-medium text-[var(--accent-signal)]">{article.authorUnit}</span>
            <span>·</span>
            <span className="inline-flex items-center gap-1 tabular-nums">
              <Clock className="h-3.5 w-3.5 text-[var(--accent-signal)]" aria-hidden="true" />
              {article.dateLabel} · {article.readTime}
            </span>
          </div>
        </div>
      </section>

      <article className="bg-background py-14 md:py-20">
        <div className="mx-auto max-w-4xl px-6 md:px-12">
          <div className="mb-8 rounded-md border border-border bg-card p-6">
            <span className="text-[11px] font-semibold uppercase tracking-[1px] text-[var(--accent-signal-foreground)]">
              Key Highlights
            </span>
            <ul className="mt-3 space-y-2 text-[15px] text-foreground">
              {article.takeaways.map((point) => (
                <li key={point} className="flex items-start gap-2.5">
                  <CheckCircle2
                    className="mt-0.5 h-4 w-4 shrink-0 text-[var(--accent-signal-foreground)]"
                    aria-hidden="true"
                  />
                  <span>{point}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="space-y-5 text-[17px] leading-[29px] text-muted-foreground">
            {article.body.map((paragraph, idx) => (
              <p key={idx}>{paragraph}</p>
            ))}
          </div>

          <div className="mt-10 border-t border-border pt-6">
            <Link
              href="/news"
              className="inline-flex items-center gap-2 text-[14px] font-medium text-[var(--accent-signal-foreground)] hover:text-foreground"
            >
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              <span>Back to All News Dispatches</span>
            </Link>
          </div>
        </div>
      </article>

      <section className="border-t border-border bg-white py-14 md:py-20">
        <div className="mx-auto max-w-7xl px-6 md:px-12">
          <h2 className="mb-8 text-[26px] font-medium text-foreground md:text-[32px]">
            More from The Dispatch
          </h2>
          <div className="grid grid-cols-1 gap-8 md:grid-cols-2">
            {related.map((item) => (
              <Link
                key={item.slug}
                href={`/news/${item.slug}`}
                className="group flex flex-col gap-2.5 rounded-md border border-border bg-card p-5"
              >
                <span className="text-[11px] font-semibold uppercase tracking-[0.9px] text-[var(--accent-signal-foreground)]">
                  {item.category} · {item.dateLabel}
                </span>
                <h3 className="text-[22px] leading-[28px] font-medium text-foreground group-hover:text-[var(--accent-signal-foreground)]">
                  {item.title}
                </h3>
                <p className="text-[14px] leading-[22px] text-muted-foreground">{item.summary}</p>
              </Link>
            ))}
          </div>
        </div>
      </section>
    </>
  );
}

export function NewsArticlePage({ slug = 'extended-24-hour-library-access' }: { slug?: string }) {
  return (
    <MotionConfig reducedMotion="user">
      <UnionContentProvider>
        <div className="min-h-screen bg-background text-foreground antialiased selection:bg-primary selection:text-primary-foreground">
          <LandingHeader activePage="news" />
          <main>
            <NewsArticleBody slug={slug} />
          </main>
          <LandingFooter />
        </div>
      </UnionContentProvider>
    </MotionConfig>
  );
}
