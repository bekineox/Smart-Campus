'use client';

import Link from 'next/link';
import { motion, useReducedMotion } from 'framer-motion';
import { fadeUp, staggerContainer } from '@/features/landing/union-data';
import { useUnionBlock } from '@/features/landing/useUnionContent';

const DEFAULT_ABOUT_HERO = {
  eyebrow: 'About Us',
  headline: 'More than a union. A voice for every student.',
  subheadline:
    'Representing students, strengthening communities and creating opportunities for a better university experience.',
  imageUrl: '/images/union/about-hero.jpg',
  imageAlt: 'Arba Minch University campus courtyard and architecture in morning sunlight',
};

const DEFAULT_ABOUT_STORY = {
  eyebrow: 'OUR STORY',
  headline: 'Built on the power of student representation.',
  subheadline:
    'The Arba Minch University Student Union serves as the constitutional voice of the student body—connecting students across every college, campus, and academic discipline.',
  body: 'Guided by an elected Student Council and standing executive committees, the Union turns everyday student feedback into senate proposals, welfare initiatives, and transparent Campus Care accountability.',
  imageUrl: '/images/union/about-story.jpg',
  imageAlt: 'Arba Minch University student representatives discussing union governance',
  meta: {
    secondaryBody:
      'Through delegated campus councils, the Union coordinates unified representation and shared student services across Main, Chamo, Abaya, Kulfo, Sawla, and Nech Sar campuses.',
    caption: 'Student representatives collaborating on policy and campus community initiatives.',
  },
};

export function AboutHeroSection() {
  const reduceMotion = useReducedMotion();
  const hero = useUnionBlock('about', 'hero', DEFAULT_ABOUT_HERO);

  return (
    <section
      id="about-hero"
      aria-labelledby="about-hero-heading"
      className="relative flex min-h-[75vh] items-end overflow-hidden bg-[#142438] text-white"
    >
      <img
        src={hero.imageUrl}
        alt={hero.imageAlt}
        loading="eager"
        decoding="async"
        fetchPriority="high"
        className="absolute inset-0 h-full w-full object-cover"
      />
      <div
        aria-hidden="true"
        className="absolute inset-0 bg-gradient-to-t from-[#142438] via-[#142438]/80 to-[#142438]/55"
      />

      <div className="relative z-10 mx-auto w-full max-w-7xl px-6 pt-32 pb-16 md:px-12 md:pb-24">
        <motion.div
          initial={reduceMotion ? false : 'hidden'}
          animate="visible"
          variants={staggerContainer}
          className="flex max-w-3xl flex-col gap-4"
        >
          <motion.nav aria-label="Breadcrumb" variants={fadeUp} className="flex items-center gap-2">
            <Link
              href="/"
              className="text-[12px] leading-4 font-semibold uppercase tracking-[1.2px] text-[#F4F0E8]/80 transition-colors hover:text-[#FFEDE3]"
            >
              Home
            </Link>
            <span
              className="text-[12px] leading-4 font-semibold text-[#FFEDE3]"
              aria-hidden="true"
            >
              /
            </span>
            <span className="text-[12px] leading-4 font-semibold uppercase tracking-[1.2px] text-[#FFEDE3]">
              About Us
            </span>
          </motion.nav>

          <motion.h1
            id="about-hero-heading"
            variants={fadeUp}
            className="font-display text-balance text-[36px] leading-[1.12] font-medium tracking-[-0.02em] text-white sm:text-[48px] md:text-[64px] md:leading-[70px] md:tracking-[-1px]"
          >
            {hero.headline}
          </motion.h1>

          <motion.p
            variants={fadeUp}
            className="max-w-2xl text-pretty text-[18px] leading-[28px] text-[#F4F0E8]"
          >
            {hero.subheadline}
          </motion.p>
        </motion.div>
      </div>
    </section>
  );
}

export function AboutStorySection() {
  const reduceMotion = useReducedMotion();
  const story = useUnionBlock('about', 'story', DEFAULT_ABOUT_STORY);

  return (
    <section
      id="our-story"
      aria-labelledby="our-story-heading"
      className="bg-[#F4F0E8] py-16 text-[#142438] md:py-24"
    >
      <motion.div
        initial={reduceMotion ? false : 'hidden'}
        whileInView="visible"
        viewport={{ once: true, amount: 0.15 }}
        variants={fadeUp}
        className="mx-auto grid max-w-7xl grid-cols-1 items-center gap-8 px-6 md:px-12 lg:grid-cols-12 lg:gap-12"
      >
        <div className="flex flex-col gap-6 lg:col-span-5">
          <span className="text-[12px] leading-4 font-semibold uppercase tracking-[1.2px] text-[#83542C]">
            {story.eyebrow}
          </span>
          <h2
            id="our-story-heading"
            className="font-display text-balance text-[28px] leading-[34px] font-medium tracking-[-0.25px] text-[#142438] md:text-[40px] md:leading-[46px] md:tracking-[-0.5px]"
          >
            {story.headline}
          </h2>
          <p className="text-pretty text-[18px] leading-[28px] text-[#223146]">
            {story.subheadline}
          </p>
          <div className="flex flex-col gap-3 border-l-2 border-[#B98256] pl-4">
            <p className="text-pretty text-[16px] leading-[26px] text-[#223146]">
              {story.body}
            </p>
            <p className="text-pretty text-[16px] leading-[26px] text-[#223146]">
              {story.meta?.secondaryBody}
            </p>
          </div>
        </div>

        <div className="lg:col-span-7">
          <figure className="group overflow-hidden rounded-[2px]">
            <img
              src={story.imageUrl}
              alt={story.imageAlt}
              className="aspect-[4/3] w-full object-cover transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-105"
            />
            <figcaption className="mt-4 text-[14px] leading-[22px] text-[#223146]">
              {story.meta?.caption}
            </figcaption>
          </figure>
        </div>
      </motion.div>
    </section>
  );
}

export function AboutHeroAndStory() {
  return (
    <>
      <AboutHeroSection />
      <AboutStorySection />
    </>
  );
}
