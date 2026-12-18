'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { motion, useReducedMotion } from 'framer-motion';
import { ArrowRight, BellRing, Clock } from 'lucide-react';
import { NEWS_ARTICLES } from '../news-data';
import {
  FALLBACK_PUBLIC_ADVISORIES,
  PublicAdvisoryItem,
  PublicOverviewResponse,
} from '../services-data';
import { EASE_OUT, MOTION_DURATION } from '../union-data';
import { mergeNewsWithCms, useUnionContent } from '../useUnionContent';

function formatAdvisoryDate(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return 'Active Notice';
  return d.toLocaleDateString('en-US', { month: 'short', day: '2-digit', year: 'numeric' });
}

export function NewsFeaturedAndBulletins() {
  const reduceMotion = useReducedMotion();
  const { news: liveNews } = useUnionContent();
  const [advisories, setAdvisories] = useState<readonly PublicAdvisoryItem[]>(
    FALLBACK_PUBLIC_ADVISORIES
  );
  const [hasLiveFeed, setHasLiveFeed] = useState(false);

  const articles = mergeNewsWithCms(NEWS_ARTICLES, liveNews);
  const featured = articles.find((item) => item.featured) ?? articles[0];

  useEffect(() => {
    let active = true;
    fetch('/api/public/overview')
      .then((res) => (res.ok ? res.json() : null))
      .then((payload: PublicOverviewResponse | null) => {
        if (!active || !payload) return;
        if (payload.hasLiveData) {
          setHasLiveFeed(true);
          if (payload.advisories.length > 0) {
            setAdvisories(payload.advisories);
          }
        }
      })
      .catch(() => {
        // Fallback advisories stay rendered
      });
    return () => {
      active = false;
    };
  }, []);

  return (
    <section
      id="featured-dispatch"
      aria-labelledby="featured-dispatch-heading"
      className="border-b border-[#E6E2DA] bg-[#F4F0E8] py-16 text-[#142438] md:py-24"
    >
      <div className="mx-auto grid max-w-7xl grid-cols-1 items-start gap-10 px-6 md:px-12 lg:grid-cols-12">
        {/* Featured Article (7 cols) */}
        <motion.article
          initial={reduceMotion ? false : { opacity: 0, transform: 'translateY(14px)' }}
          whileInView={{ opacity: 1, transform: 'translateY(0px)' }}
          viewport={{ once: true, amount: 0.2 }}
          transition={{ duration: MOTION_DURATION.reveal, ease: EASE_OUT }}
          className="group flex flex-col gap-4 lg:col-span-7"
        >
          <div className="overflow-hidden rounded-md border border-[#E6E2DA]">
            <img
              src={featured.image}
              alt={featured.imageAlt}
              className="aspect-[16/9] w-full object-cover transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] pointer-fine:group-hover:scale-105"
            />
          </div>

          <div className="flex flex-wrap items-center gap-3 text-[12px]">
            <span className="rounded-md bg-[#142438] px-2.5 py-1 font-semibold uppercase tracking-[0.9px] text-white">
              Featured Dispatch
            </span>
            <span className="font-semibold uppercase tracking-[0.9px] text-[#83542C]">
              {featured.category}
            </span>
            <span className="inline-flex items-center gap-1 tabular-nums text-[#223146]">
              <Clock className="h-3.5 w-3.5 text-[#83542C]" aria-hidden="true" />
              {featured.dateLabel} · {featured.readTime}
            </span>
          </div>

          <h2
            id="featured-dispatch-heading"
            className="text-balance text-[28px] leading-[34px] font-medium tracking-[-0.015em] text-[#142438] md:text-[38px] md:leading-[44px]"
          >
            {featured.title}
          </h2>

          <p className="text-pretty text-[16px] leading-[26px] text-[#223146]">{featured.summary}</p>

          <div className="flex flex-wrap items-center justify-between gap-4 border-t border-[#E6E2DA] pt-4">
            <span className="text-[13px] font-medium text-[#364B41]">By {featured.authorUnit}</span>
            <Link
              href={`/news/${featured.slug}`}
              className="icon-nudge inline-flex items-center gap-1.5 text-[14px] font-medium text-[#142438] underline decoration-[#B98256] underline-offset-4 transition-colors hover:text-[#83542C]"
            >
              <span>Read Full Dispatch</span>
              <ArrowRight className="h-4 w-4 transition-transform" aria-hidden="true" />
            </Link>
          </div>
        </motion.article>

        {/* Live Official Bulletins Sidebar (5 cols) */}
        <aside className="rounded-md border border-[#E6E2DA] bg-white p-6 md:p-7 lg:col-span-5">
          <div className="mb-4 flex items-center justify-between gap-2 border-b border-[#E6E2DA] pb-3">
            <div className="flex items-center gap-2">
              <BellRing className="h-4 w-4 text-[#83542C]" aria-hidden="true" />
              <h3 className="text-[16px] font-semibold text-[#142438]">Official Campus Bulletins</h3>
            </div>
            <span className="rounded-md bg-[#F4F0E8] px-2 py-0.5 text-[12px] font-semibold uppercase tracking-[0.6px] text-[#364B41]">
              {hasLiveFeed ? 'Live feed' : 'Union desk'}
            </span>
          </div>

          <div className="divide-y divide-[#E6E2DA]">
            {advisories.slice(0, 4).map((adv) => (
              <div key={adv.id} className="py-4 first:pt-1 last:pb-1">
                <div className="flex flex-wrap items-center justify-between gap-2 text-[12px] font-semibold uppercase tracking-[0.8px]">
                  <span className="text-[#83542C]">
                    {adv.departmentName || 'Student Welfare Office'}
                  </span>
                  <span className="tabular-nums text-[#667085]">
                    {formatAdvisoryDate(adv.createdAt)}
                  </span>
                </div>
                <p className="mt-1 text-[15px] font-semibold text-[#142438]">{adv.title}</p>
                <p className="mt-1 text-[13px] leading-[20px] text-[#667085]">{adv.message}</p>
              </div>
            ))}
          </div>

          <div className="mt-5 border-t border-[#E6E2DA] pt-4">
            <Link
              href="/services/track-concerns"
              className="icon-nudge inline-flex items-center gap-1.5 text-[13px] font-medium text-[#83542C] hover:text-[#142438]"
            >
              <span>Inspect Campus Care ticket ledger</span>
              <ArrowRight className="h-3.5 w-3.5 transition-transform" aria-hidden="true" />
            </Link>
          </div>
        </aside>
      </div>
    </section>
  );
}
