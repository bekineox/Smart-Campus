'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { motion, MotionConfig, useReducedMotion, useScroll, useSpring } from 'framer-motion';
import { ArrowLeft, Check, CheckCircle2, Clock, Link2 } from 'lucide-react';
import { LandingHeader } from './components/LandingHeader';
import { LandingFooter } from './components/LandingFooter';
import { HeroBackdropScrim } from './components/HeroBackdropScrim';
import { getNewsArticleBySlug, NEWS_ARTICLES } from './news-data';
import { mergeNewsWithCms, UnionContentProvider, useUnionContent } from './useUnionContent';

function NewsArticleBody({ slug }: { slug: string }) {
  const reduceMotion = useReducedMotion();
  const { scrollYProgress } = useScroll();
  const progressScale = useSpring(scrollYProgress, {
    stiffness: 200,
    damping: 30,
    restDelta: 0.001,
  });
  const [copied, setCopied] = useState(false);

  const { news: liveNews } = useUnionContent();
  const merged = mergeNewsWithCms(NEWS_ARTICLES, liveNews);
  const article = merged.find((item) => item.slug === slug) ?? getNewsArticleBySlug(slug);
  const related = merged.filter((item) => item.slug !== article.slug).slice(0, 2);

  const handleCopyLink = async () => {
    if (typeof window === 'undefined' || !navigator.clipboard) return;
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      // Ignore clipboard permission errors
    }
  };

  return (
    <>
      {!reduceMotion && (
        <motion.div
          aria-hidden="true"
          style={{ scaleX: progressScale, transformOrigin: 'left' }}
          className="fixed inset-x-0 top-16 z-30 h-[2px] bg-[#B98256]"
        />
      )}

      <section className="relative flex min-h-[62vh] items-end overflow-hidden bg-[#142438] text-white">
        <div className="pointer-events-none absolute inset-0 overflow-hidden">
          <img
            src={article.image}
            alt={article.imageAlt}
            loading="eager"
            decoding="async"
            fetchPriority="high"
            className="h-full w-full object-cover saturate-[1.05] contrast-[1.03]"
          />
          <HeroBackdropScrim bottomStrength="deep" />
        </div>

        <div className="relative z-10 mx-auto w-full max-w-5xl px-6 pt-32 pb-14 md:px-12">
          <nav
            aria-label="Breadcrumb"
            className="mb-4 flex flex-wrap items-center gap-2 text-[12px] font-semibold uppercase tracking-[1.2px]"
          >
            <Link href="/" className="text-[#F4F0E8]/80 hover:text-[#FFEDE3]">
              Home
            </Link>
            <span aria-hidden="true" className="text-[#FFEDE3]">
              /
            </span>
            <Link href="/news" className="text-[#F4F0E8]/80 hover:text-[#FFEDE3]">
              News
            </Link>
            <span aria-hidden="true" className="text-[#FFEDE3]">
              /
            </span>
            <span className="text-[#FFEDE3]">{article.category}</span>
          </nav>

          <h1 className="text-balance text-[32px] leading-[1.14] font-medium text-white md:text-[48px] md:leading-[54px]">
            {article.title}
          </h1>

          <div className="mt-5 flex flex-wrap items-center justify-between gap-4">
            <div className="flex flex-wrap items-center gap-4 text-[13px] text-[#F4F0E8]/90">
              <span className="font-medium text-[#E5B88E]">{article.authorUnit}</span>
              <span aria-hidden="true">·</span>
              <span className="inline-flex items-center gap-1 tabular-nums">
                <Clock className="h-3.5 w-3.5 text-[#E5B88E]" aria-hidden="true" />
                {article.dateLabel} · {article.readTime}
              </span>
            </div>

            <button
              type="button"
              onClick={() => void handleCopyLink()}
              className="pressable inline-flex cursor-pointer items-center gap-1.5 rounded-md border border-white/25 bg-[#0B1C30]/60 px-3 py-1.5 text-[12.5px] font-medium text-[#F4F0E8] backdrop-blur-md transition-colors hover:border-[#B98256] hover:text-[#E5B88E] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B98256]"
            >
              {copied ? (
                <>
                  <Check className="h-3.5 w-3.5 text-[#DEF7E8]" aria-hidden="true" />
                  <span>Link copied</span>
                </>
              ) : (
                <>
                  <Link2 className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Copy link</span>
                </>
              )}
            </button>
          </div>
        </div>
      </section>

      <article className="bg-[#F4F0E8] py-14 md:py-20">
        <div className="mx-auto max-w-4xl px-6 md:px-12">
          <div className="mb-8 rounded-md border border-[#E6E2DA] bg-white p-6">
            <span className="text-[12px] font-semibold uppercase tracking-[1px] text-[#364B41]">
              Key Highlights
            </span>
            <ul className="mt-3 space-y-2 text-[15px] text-[#142438]">
              {article.takeaways.map((point) => (
                <li key={point} className="flex items-start gap-2.5">
                  <CheckCircle2
                    className="mt-0.5 h-4 w-4 shrink-0 text-[#83542C]"
                    aria-hidden="true"
                  />
                  <span>{point}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="space-y-5 text-[17px] leading-[29px] text-[#223146]">
            {article.body.map((paragraph, idx) => (
              <p key={idx}>{paragraph}</p>
            ))}
          </div>

          <div className="mt-10 border-t border-[#E6E2DA] pt-6">
            <Link
              href="/news"
              className="inline-flex items-center gap-2 text-[14px] font-medium text-[#83542C] hover:text-[#142438]"
            >
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              <span>Back to All News Dispatches</span>
            </Link>
          </div>
        </div>
      </article>

      <section className="border-t border-[#E6E2DA] bg-white py-14 md:py-20">
        <div className="mx-auto max-w-7xl px-6 md:px-12">
          <h2 className="mb-8 text-[26px] font-medium text-[#142438] md:text-[32px]">
            More from The Dispatch
          </h2>
          <div className="grid grid-cols-1 gap-8 md:grid-cols-2">
            {related.map((item) => (
              <Link
                key={item.slug}
                href={`/news/${item.slug}`}
                className="group flex flex-col gap-2.5 rounded-md border border-[#E6E2DA] bg-[#FEFCF8] p-5"
              >
                <span className="text-[12px] font-semibold uppercase tracking-[0.9px] text-[#83542C]">
                  {item.category} · {item.dateLabel}
                </span>
                <h3 className="text-[22px] leading-[28px] font-medium text-[#142438] group-hover:text-[#83542C]">
                  {item.title}
                </h3>
                <p className="text-[14px] leading-[22px] text-[#667085]">{item.summary}</p>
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
        <div className="min-h-screen bg-[#F4F0E8] text-[#142438] antialiased selection:bg-[#B98256] selection:text-[#142438]">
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
