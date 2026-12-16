'use client';

import { useState } from 'react';
import Link from 'next/link';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { EASE_OUT, VIEWPORT_ONCE, editorialMedia, fadeUp, staggerContainer } from '@/features/landing/union-data';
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
      className="bg-background py-16 text-foreground md:py-24"
    >
      <motion.div
        initial={reduceMotion ? false : 'hidden'}
        whileInView="visible"
        viewport={VIEWPORT_ONCE}
        variants={staggerContainer}
        className="mx-auto grid max-w-7xl grid-cols-1 items-center gap-8 px-6 md:px-12 lg:grid-cols-12 lg:gap-12"
      >
        <motion.div variants={fadeUp} className="flex flex-col gap-6 lg:col-span-5">
          <span className="text-[12px] leading-4 font-semibold uppercase tracking-[1.2px] text-[var(--accent-signal-foreground)]">
            {block.eyebrow}
          </span>

          <h2
            id="about-heading"
            className="text-balance text-[28px] leading-[34px] font-medium tracking-[-0.25px] text-foreground md:text-[40px] md:leading-[46px] md:tracking-[-0.5px]"
          >
            {block.headline}
          </h2>

          <p className="text-pretty text-[18px] leading-[28px] text-muted-foreground">
            {block.subheadline}
          </p>

          <p className="text-pretty text-[16px] leading-[26px] text-muted-foreground">
            {block.body}
          </p>

          <div className="flex flex-wrap items-center gap-6 border-t border-border pt-4">
            <button
              type="button"
              onClick={() => setActiveTab((prev) => (prev === 'mission' ? null : 'mission'))}
              aria-pressed={activeTab === 'mission'}
              className={`text-[14px] leading-5 font-medium tracking-[0.2px] underline underline-offset-4 transition-colors duration-150 cursor-pointer ${
                activeTab === 'mission'
                  ? 'text-[var(--accent-signal-foreground)] decoration-[#2563EB]'
                  : 'text-foreground decoration-[#3B82F6] hover:text-[var(--accent-signal-foreground)]'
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
                  ? 'text-[var(--accent-signal-foreground)] decoration-[#2563EB]'
                  : 'text-foreground decoration-[#3B82F6] hover:text-[var(--accent-signal-foreground)]'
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
                transition={{ duration: 0.2, ease: EASE_OUT }}
                className="rounded-md border-l-2 border-[var(--accent-signal)] bg-card p-4 text-[14px] leading-6 text-muted-foreground"
              >
                {statementText}
              </motion.p>
            )}
          </AnimatePresence>

          <div className="pt-1">
            <Link
              href={block.ctaHref}
              className="pressable inline-flex items-center justify-center rounded-md border border-foreground/25 px-6 py-4 text-[14px] leading-5 font-medium tracking-[0.2px] text-foreground transition-colors duration-150 hover:bg-primary hover:text-primary-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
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
            <figcaption className="mt-4 text-[14px] leading-[22px] text-muted-foreground">
              {block.meta?.caption}
            </figcaption>
          </figure>
        </motion.div>
      </motion.div>
    </section>
  );
}
