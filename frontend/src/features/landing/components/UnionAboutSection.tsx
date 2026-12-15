'use client';

import { useState } from 'react';
import Link from 'next/link';
import { motion, useReducedMotion } from 'framer-motion';
import { ArrowRight, Compass, Users2 } from 'lucide-react';
import { EASE_OUT, fadeUp } from '@/features/landing/union-data';
import { useUnionBlock } from '@/features/landing/useUnionContent';

const UNION_STATEMENTS = {
  mission:
    'To champion student academic freedom, campus welfare, and equitable services through transparent, accountable student leadership across every AMU campus.',
  vision:
    'A unified, vibrant university community where every Arba Minch University student has direct agency in governance, innovation, and campus life.',
} as const;

const DEFAULT_ABOUT_BLOCK = {
  eyebrow: 'THE UNION',
  headline: 'A union built around students.',
  subheadline:
    'The Student Union exists to represent student interests, strengthen campus communities and create meaningful opportunities for every student.',
  body: 'Across every college and campus at Arba Minch University, elected student leaders and council committees work alongside faculty and administration to turn student priorities into lasting institutional action.',
  ctaLabel: 'About the Union',
  ctaHref: '/about',
  imageUrl: '/images/union/about-courtyard.jpg',
  imageAlt: 'Arba Minch University students collaborating in an outdoor sunlit campus courtyard',
};

export function UnionAboutSection() {
  const reduceMotion = useReducedMotion();
  const [activeTab, setActiveTab] = useState<'mission' | 'vision' | null>(null);
  const block = useUnionBlock('home', 'about', DEFAULT_ABOUT_BLOCK);

  return (
    <section
      id="about"
      aria-labelledby="about-heading"
      className="bg-[#F6F3EC] py-20 text-[#142438] md:py-28"
    >
      <motion.div
        initial={reduceMotion ? false : 'hidden'}
        whileInView="visible"
        viewport={{ once: true, amount: 0.15 }}
        variants={fadeUp}
        className="mx-auto grid max-w-7xl grid-cols-1 items-center gap-12 px-6 md:px-12 lg:grid-cols-12 lg:gap-16"
      >
        <div className="flex flex-col gap-6 lg:col-span-6">
          <div className="flex items-center gap-3">
            <span className="h-px w-8 bg-[#C88A55]" aria-hidden="true" />
            <span className="text-[12px] leading-4 font-semibold uppercase tracking-[0.14em] text-[#83542C]">
              {block.eyebrow}
            </span>
          </div>

          <h2
            id="about-heading"
            className="font-display text-balance text-[32px] leading-[1.15] font-medium tracking-[-0.02em] text-[#0B1726] md:text-[44px] md:leading-[1.12]"
          >
            {block.headline}
          </h2>

          <p className="text-pretty text-[18px] leading-[29px] text-[#1E2E42]">{block.subheadline}</p>

          <p className="text-pretty text-[15.5px] leading-[26px] text-[#3B4B5E]">{block.body}</p>

          {/* Segmented Mandate Controls */}
          <div className="flex flex-wrap items-center gap-3 border-t border-[#E3DDD0] pt-5">
            <button
              type="button"
              onClick={() => setActiveTab((prev) => (prev === 'mission' ? null : 'mission'))}
              aria-pressed={activeTab === 'mission'}
              className={`inline-flex items-center gap-2 rounded-[4px] border px-4 py-2 text-[13.5px] font-semibold transition-colors duration-150 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#83542C] ${
                activeTab === 'mission'
                  ? 'border-[#0B1726] bg-[#0B1726] text-white'
                  : 'border-[#D8D0C0] bg-white text-[#142438] hover:border-[#83542C] hover:text-[#83542C]'
              }`}
            >
              Our Mission
            </button>
            <button
              type="button"
              onClick={() => setActiveTab((prev) => (prev === 'vision' ? null : 'vision'))}
              aria-pressed={activeTab === 'vision'}
              className={`inline-flex items-center gap-2 rounded-[4px] border px-4 py-2 text-[13.5px] font-semibold transition-colors duration-150 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#83542C] ${
                activeTab === 'vision'
                  ? 'border-[#0B1726] bg-[#0B1726] text-white'
                  : 'border-[#D8D0C0] bg-white text-[#142438] hover:border-[#83542C] hover:text-[#83542C]'
              }`}
            >
              Our Vision
            </button>
          </div>

          {activeTab && (
            <motion.p
              key={activeTab}
              initial={reduceMotion ? { opacity: 0.8 } : { opacity: 0, transform: 'translateY(4px)' }}
              animate={{ opacity: 1, transform: 'translateY(0px)' }}
              transition={{ duration: 0.18, ease: EASE_OUT }}
              className="rounded-[4px] border border-[#E3DDD0] border-l-4 border-l-[#C88A55] bg-white p-4 text-[14.5px] leading-6 text-[#223146] shadow-xs"
            >
              {UNION_STATEMENTS[activeTab]}
            </motion.p>
          )}

          <div className="pt-2">
            <Link
              href={block.ctaHref}
              className="icon-nudge-group pressable inline-flex items-center gap-2 rounded-[4px] border border-[#0B1726] px-6 py-3.5 text-[14px] leading-5 font-semibold tracking-[0.2px] text-[#0B1726] transition-colors duration-150 hover:bg-[#0B1726] hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0B1726]"
            >
              <span>{block.ctaLabel}</span>
              <ArrowRight className="icon-nudge h-4 w-4" aria-hidden="true" />
            </Link>
          </div>
        </div>

        <div className="lg:col-span-6">
          <div className="flex flex-col gap-4">
            <figure className="group overflow-hidden rounded-[6px] border border-[#E3DDD0] bg-white p-2 shadow-sm">
              <div className="overflow-hidden rounded-[4px]">
                <img
                  src={block.imageUrl}
                  alt={block.imageAlt}
                  className="aspect-[4/3] w-full object-cover transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-105"
                />
              </div>
              <figcaption className="px-2 pt-3 pb-1 text-[13.5px] leading-[22px] text-[#3B4B5E]">
                Student delegates and organizers preparing semester initiatives at Main Campus.
              </figcaption>
            </figure>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="flex items-start gap-3 rounded-[6px] border border-[#E3DDD0] bg-white p-4">
                <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-[4px] bg-[#0B1726] text-[#C88A55]">
                  <Compass className="h-4 w-4" aria-hidden="true" />
                </span>
                <div>
                  <p className="text-[14px] font-semibold text-[#0B1726]">6 AMU Campuses</p>
                  <p className="text-[12.5px] leading-5 text-[#475569]">
                    Unified council coverage across every academic wing.
                  </p>
                </div>
              </div>
              <div className="flex items-start gap-3 rounded-[6px] border border-[#E3DDD0] bg-white p-4">
                <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-[4px] bg-[#0F6B5B] text-white">
                  <Users2 className="h-4 w-4" aria-hidden="true" />
                </span>
                <div>
                  <p className="text-[14px] font-semibold text-[#0B1726]">Student Elected</p>
                  <p className="text-[12.5px] leading-5 text-[#475569]">
                    Direct senate committees &amp; Campus Care oversight.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </motion.div>
    </section>
  );
}
