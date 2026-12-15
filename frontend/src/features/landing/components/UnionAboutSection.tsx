'use client';

import { useState } from 'react';
import Link from 'next/link';
import { motion, useReducedMotion } from 'framer-motion';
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
      className="border-b border-[#E2E8F0] bg-white py-16 text-[#0F172A] md:py-24"
    >
      <motion.div
        initial={reduceMotion ? false : 'hidden'}
        whileInView="visible"
        viewport={{ once: true, amount: 0.15 }}
        variants={fadeUp}
        className="mx-auto grid max-w-7xl grid-cols-1 items-center gap-8 px-6 md:px-12 lg:grid-cols-12 lg:gap-12"
      >
        <div className="flex flex-col gap-6 lg:col-span-5">
          <span className="text-[12px] leading-4 font-semibold uppercase tracking-[1.2px] text-[#2563EB]">
            {block.eyebrow}
          </span>

          <h2
            id="about-heading"
            className="font-display text-balance text-[28px] leading-[34px] font-medium tracking-[-0.25px] text-[#0F172A] md:text-[40px] md:leading-[46px] md:tracking-[-0.5px]"
          >
            {block.headline}
          </h2>

          <p className="text-pretty text-[18px] leading-[28px] text-[#0F172A]">
            {block.subheadline}
          </p>

          <p className="text-pretty text-[16px] leading-[26px] text-[#475569]">{block.body}</p>

          <div className="flex flex-wrap items-center gap-6 border-t border-[#E2E8F0] pt-4">
            <button
              type="button"
              onClick={() => setActiveTab((prev) => (prev === 'mission' ? null : 'mission'))}
              aria-pressed={activeTab === 'mission'}
              className={`text-[14px] leading-5 font-semibold tracking-[0.1px] underline underline-offset-4 transition-colors duration-150 cursor-pointer ${
                activeTab === 'mission'
                  ? 'text-[#2563EB] decoration-[#2563EB]'
                  : 'text-[#0F172A] decoration-[#0D9488] hover:text-[#2563EB]'
              }`}
            >
              Our Mission
            </button>
            <button
              type="button"
              onClick={() => setActiveTab((prev) => (prev === 'vision' ? null : 'vision'))}
              aria-pressed={activeTab === 'vision'}
              className={`text-[14px] leading-5 font-semibold tracking-[0.1px] underline underline-offset-4 transition-colors duration-150 cursor-pointer ${
                activeTab === 'vision'
                  ? 'text-[#2563EB] decoration-[#2563EB]'
                  : 'text-[#0F172A] decoration-[#0D9488] hover:text-[#2563EB]'
              }`}
            >
              Our Vision
            </button>
          </div>

          {activeTab && (
            <motion.p
              key={activeTab}
              initial={
                reduceMotion ? { opacity: 0.8 } : { opacity: 0, transform: 'translateY(4px)' }
              }
              animate={{ opacity: 1, transform: 'translateY(0px)' }}
              transition={{ duration: 0.18, ease: EASE_OUT }}
              className="rounded-lg border border-[#E2E8F0] border-l-4 border-l-[#0D9488] bg-[#F8FAFC] p-4 text-[14px] leading-6 text-[#475569]"
            >
              {UNION_STATEMENTS[activeTab]}
            </motion.p>
          )}

          <div className="pt-1">
            <Link
              href={block.ctaHref}
              className="pressable inline-flex items-center justify-center rounded-md border border-[#E2E8F0] bg-white px-6 py-3.5 text-[14px] leading-5 font-semibold tracking-[0.1px] text-[#0F172A] shadow-xs transition-colors duration-150 hover:border-[#2563EB] hover:text-[#2563EB] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB]"
            >
              {block.ctaLabel}
            </Link>
          </div>
        </div>

        <div className="lg:col-span-7">
          <figure className="group overflow-hidden rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-2.5 shadow-sm">
            <div className="overflow-hidden rounded-lg">
              <img
                src={block.imageUrl}
                alt={block.imageAlt}
                className="aspect-[4/3] w-full object-cover transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-105"
              />
            </div>
            <figcaption className="px-2 pt-3 pb-1 text-[14px] leading-[22px] text-[#475569]">
              Student delegates and organizers preparing semester initiatives at Main Campus.
            </figcaption>
          </figure>
        </div>
      </motion.div>
    </section>
  );
}
