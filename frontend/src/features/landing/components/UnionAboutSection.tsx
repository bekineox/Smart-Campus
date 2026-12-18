'use client';

import { useState } from 'react';
import Link from 'next/link';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { EASE_OUT, MOTION_DURATION, VIEWPORT_ONCE, editorialMedia, fadeUp, staggerContainer } from '@/features/landing/union-data';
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
  meta: {
    caption: 'Student delegates and organizers preparing semester initiatives at Main Campus.',
    missionText: UNION_STATEMENTS.mission,
    visionText: UNION_STATEMENTS.vision,
  },
};

export function UnionAboutSection() {
  const reduceMotion = useReducedMotion();
  const [activeTab, setActiveTab] = useState<'mission' | 'vision' | null>(null);
  const block = useUnionBlock('home', 'about', DEFAULT_ABOUT_BLOCK);
  const statementText =
    activeTab === 'mission'
      ? block.meta?.missionText || UNION_STATEMENTS.mission
      : activeTab === 'vision'
        ? block.meta?.visionText || UNION_STATEMENTS.vision
        : '';

  return (
    <section
      id="about"
      aria-labelledby="about-heading"
      className="bg-[#F4F0E8] py-16 text-[#142438] md:py-24"
    >
      <motion.div
        initial={reduceMotion ? false : 'hidden'}
        whileInView="visible"
        viewport={VIEWPORT_ONCE}
        variants={staggerContainer}
        className="mx-auto grid max-w-7xl grid-cols-1 items-center gap-8 px-6 md:px-12 lg:grid-cols-12 lg:gap-12"
      >
        <motion.div variants={fadeUp} className="flex flex-col gap-6 lg:col-span-5">
          <span className="text-[12px] leading-4 font-semibold uppercase tracking-[1.2px] text-[#83542C]">
            {block.eyebrow}
          </span>

          <h2
            id="about-heading"
            className="text-balance text-[28px] leading-[34px] font-medium tracking-[-0.25px] text-[#142438] md:text-[40px] md:leading-[46px] md:tracking-[-0.5px]"
          >
            {block.headline}
          </h2>

          <p className="text-pretty text-[18px] leading-[28px] text-[#223146]">
            {block.subheadline}
          </p>

          <p className="text-pretty text-[16px] leading-[26px] text-[#223146]">
            {block.body}
          </p>

          <div className="flex flex-wrap items-center gap-6 border-t border-[#E6E2DA] pt-4">
            <button
              type="button"
              onClick={() => setActiveTab((prev) => (prev === 'mission' ? null : 'mission'))}
              aria-pressed={activeTab === 'mission'}
              className={`text-[14px] leading-5 font-medium tracking-[0.2px] underline underline-offset-4 transition-colors duration-150 cursor-pointer ${
                activeTab === 'mission'
                  ? 'text-[#83542C] decoration-[#83542C]'
                  : 'text-[#142438] decoration-[#B98256] hover:text-[#83542C]'
              }`}
            >
              Our Mission
            </button>
            <button
              type="button"
              onClick={() => setActiveTab((prev) => (prev === 'vision' ? null : 'vision'))}
              aria-pressed={activeTab === 'vision'}
              className={`text-[14px] leading-5 font-medium tracking-[0.2px] underline underline-offset-4 transition-colors duration-150 cursor-pointer ${
                activeTab === 'vision'
                  ? 'text-[#83542C] decoration-[#83542C]'
                  : 'text-[#142438] decoration-[#B98256] hover:text-[#83542C]'
              }`}
            >
              Our Vision
            </button>
          </div>

          <AnimatePresence mode="wait">
            {activeTab && (
              <motion.p
                key={activeTab}
                initial={reduceMotion ? { opacity: 0.8 } : { opacity: 0, transform: 'translateY(6px)' }}
                animate={{ opacity: 1, transform: 'translateY(0px)' }}
                exit={reduceMotion ? { opacity: 0 } : { opacity: 0, transform: 'translateY(-4px)' }}
                transition={{ duration: MOTION_DURATION.base, ease: EASE_OUT }}
                className="rounded-md border-l-2 border-[#B98256] bg-[#FEFCF8] p-4 text-[14px] leading-6 text-[#223146]"
              >
                {statementText}
              </motion.p>
            )}
          </AnimatePresence>

          <div className="pt-1">
            <Link
              href={block.ctaHref}
              className="pressable inline-flex items-center justify-center rounded-md border border-[#142438] px-6 py-4 text-[14px] leading-5 font-medium tracking-[0.2px] text-[#142438] transition-colors duration-150 hover:bg-[#142438] hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#142438]"
            >
              {block.ctaLabel}
            </Link>
          </div>
        </motion.div>

        <motion.div variants={editorialMedia} className="lg:col-span-7">
          <figure className="group overflow-hidden rounded-md">
            <img
              src={block.imageUrl}
              alt={block.imageAlt}
              className="media-zoom aspect-[4/3] w-full object-cover"
            />
            <figcaption className="mt-4 text-[14px] leading-[22px] text-[#223146]">
              {block.meta?.caption}
            </figcaption>
          </figure>
        </motion.div>
      </motion.div>
    </section>
  );
}
