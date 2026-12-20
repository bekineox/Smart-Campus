'use client';

import Link from 'next/link';
import { motion, useReducedMotion } from 'framer-motion';
import { ArrowRight, LayoutDashboard } from 'lucide-react';
import { VIEWPORT_ONCE, cardReveal, editorialMedia, fadeUp, staggerContainer } from '@/features/landing/union-data';
import { useLandingAuthSession } from '@/features/landing/useLandingAuthSession';
import { useUnionBlock } from '@/features/landing/useUnionContent';

const OPPORTUNITY_ROWS = [
  {
    title: 'Scholarships',
    description: 'Merit fellowships, research stipends, and international exchange grants.',
    image: '/images/union/club-academic.jpg',
    imageAlt: 'University students studying for merit scholarships in the library',
  },
  {
    title: 'Internships',
    description: 'Summer placements with engineering firms, NGOs, and regional institutions.',
    image: '/images/union/acad-engineering.jpg',
    imageAlt: 'Engineering students working on practical field placements',
  },
  {
    title: 'Competitions',
    description: 'National debate tournaments, design challenges, and innovation prizes.',
    image: '/images/union/activities-past-robotics.jpg',
    imageAlt: 'Student teams presenting technical prototypes at innovation competitions',
  },
  {
    title: 'Volunteering',
    description: 'Campus orientation leadership, literacy tutoring, and community initiatives.',
    image: '/images/union/activities-greening.jpg',
    imageAlt: 'Student volunteers leading environmental outreach across campus',
  },
  {
    title: 'Training and development',
    description: 'Workshops on civic leadership, public speaking, and career readiness.',
    image: '/images/union/activities-workshop.jpg',
    imageAlt: 'Students participating in leadership and career readiness workshops',
  },
];

const DEFAULT_OPPORTUNITIES_BLOCK = {
  eyebrow: 'OPPORTUNITIES',
  headline: 'Make your next move.',
  subheadline:
    'Curated pathways connecting AMU students to funding, practical experience, and leadership growth.',
  ctaLabel: 'Explore Opportunities',
  ctaHref: '/services/scholarships-internships',
  meta: {
    items: OPPORTUNITY_ROWS.map((row, idx) => ({
      id: `opp-${idx + 1}`,
      title: row.title,
      description: row.description,
      href: '/services/scholarships-internships',
      imageUrl: row.image,
      imageAlt: row.imageAlt,
    })),
  },
};

const DEFAULT_CTA_BLOCK = {
  headline: 'The university is ours to shape.',
  subheadline: 'Connect, participate and make your voice count.',
  ctaLabel: 'Join the Union',
  ctaHref: '/register',
  secondaryCtaLabel: 'Sign in to Portal',
  secondaryCtaHref: '/login',
  imageUrl: '/images/union/activities-past-orientation.jpg',
  imageAlt: 'AMU Student Union members welcoming students on campus',
};

export function OpportunitiesAndCtaSection() {
  const reduceMotion = useReducedMotion();
  const oppBlock = useUnionBlock('home', 'opportunities', DEFAULT_OPPORTUNITIES_BLOCK);
  const ctaBlock = useUnionBlock('home', 'cta', DEFAULT_CTA_BLOCK);
  const { isAuthenticated, dashboardHref } = useLandingAuthSession();
  const opportunityRows = (oppBlock.meta?.items ?? DEFAULT_OPPORTUNITIES_BLOCK.meta.items).map(
    (item, idx) => ({
      title: item.title,
      description: item.description || OPPORTUNITY_ROWS[idx % OPPORTUNITY_ROWS.length].description,
      href: item.href || '/services/scholarships-internships',
      image: item.imageUrl || OPPORTUNITY_ROWS[idx % OPPORTUNITY_ROWS.length].image,
      imageAlt: item.imageAlt || OPPORTUNITY_ROWS[idx % OPPORTUNITY_ROWS.length].imageAlt,
    })
  );

  return (
    <>
      {/* 10. Opportunities Section (Pure White) */}
      <section
        id="opportunities"
        aria-labelledby="opportunities-heading"
        className="bg-white py-16 text-[#142438] md:py-24"
      >
        <motion.div
          initial={reduceMotion ? false : 'hidden'}
          whileInView="visible"
          viewport={VIEWPORT_ONCE}
          variants={staggerContainer}
          className="mx-auto grid max-w-7xl grid-cols-1 items-start gap-8 px-6 md:px-12 lg:grid-cols-12"
        >
          <motion.div variants={fadeUp} className="flex flex-col gap-4 lg:col-span-4">
            <span className="text-[12px] leading-4 font-semibold uppercase tracking-[1.2px] text-[#83542C]">
              {oppBlock.eyebrow}
            </span>
            <h2
              id="opportunities-heading"
              className="text-balance text-[28px] leading-[34px] font-medium tracking-[-0.25px] text-[#142438] md:text-[40px] md:leading-[46px] md:tracking-[-0.5px]"
            >
              {oppBlock.headline}
            </h2>
            <p className="text-pretty text-[16px] leading-[26px] text-[#667085]">
              {oppBlock.subheadline}
            </p>
            <div className="pt-2">
              <Link
                href={oppBlock.ctaHref}
                className="pressable inline-flex items-center justify-center rounded-md border border-[#142438] px-6 py-4 text-[14px] leading-5 font-medium tracking-[0.2px] text-[#142438] transition-colors duration-150 hover:bg-[#142438] hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#142438]"
              >
                {oppBlock.ctaLabel}
              </Link>
            </div>
          </motion.div>

          <motion.div variants={staggerContainer} className="divide-y divide-[#E6E2DA] border-y border-[#E6E2DA] lg:col-span-8">
            {opportunityRows.map((item) => (
              <motion.div key={item.title} variants={cardReveal}>
                <Link
                  href={item.href}
                  className="icon-nudge-group group flex items-center justify-between gap-4 py-5 transition-colors duration-200 hover:bg-[#FEFCF8]"
                >
                  <div className="flex items-center gap-4">
                    <div className="hidden h-16 w-24 shrink-0 overflow-hidden rounded-md border border-[#E6E2DA] sm:block">
                      <img
                        src={item.image}
                        alt={item.imageAlt}
                        className="media-zoom h-full w-full object-cover"
                      />
                    </div>
                    <div className="flex flex-col gap-1">
                      <h3 className="text-[20px] leading-7 font-semibold tracking-[-0.1px] text-[#142438] transition-colors duration-150 group-hover:text-[#83542C]">
                        {item.title}
                      </h3>
                      <p className="text-[14px] leading-[22px] text-[#667085]">{item.description}</p>
                    </div>
                  </div>
                  <ArrowRight
                    className="icon-nudge h-5 w-5 shrink-0 text-[#B98256]"
                    aria-hidden="true"
                  />
                </Link>
              </motion.div>
            ))}
          </motion.div>
        </motion.div>
      </section>

      {/* 11. Final Call to Action (Midnight Ink) */}
      <section
        id="join"
        aria-labelledby="join-heading"
        className="border-t border-[#38485D] bg-[#142438] py-24 text-white md:py-32"
      >
        <motion.div
          initial={reduceMotion ? false : 'hidden'}
          whileInView="visible"
          viewport={VIEWPORT_ONCE}
          variants={staggerContainer}
          className="mx-auto grid max-w-6xl grid-cols-1 items-center gap-10 px-6 md:px-12 lg:grid-cols-12"
        >
          <motion.div variants={fadeUp} className="flex flex-col items-start gap-6 text-left lg:col-span-7">
            <span className="h-px w-12 bg-[#B98256]" aria-hidden="true" />
            <h2
              id="join-heading"
              className="text-balance text-[30px] leading-[36px] font-medium tracking-[-0.4px] text-white md:text-[48px] md:leading-[54px] md:tracking-[-0.75px]"
            >
              {ctaBlock.headline}
            </h2>
            <p className="max-w-xl text-pretty text-[18px] leading-[28px] text-[#F4F0E8]">
              {ctaBlock.subheadline}
            </p>
            <div className="flex flex-wrap items-center gap-4 pt-2">
              {isAuthenticated ? (
                <>
                  <Link
                    href={dashboardHref}
                    className="pressable inline-flex items-center justify-center gap-2 rounded-md bg-white px-10 py-4 text-[14px] leading-5 font-semibold tracking-[0.2px] text-[#142438] transition-colors duration-150 hover:bg-[#B98256] hover:text-[#142438] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B98256]"
                  >
                    <LayoutDashboard className="h-4 w-4" aria-hidden="true" />
                    <span>Go to Dashboard</span>
                  </Link>
                  <Link
                    href="/services/track-concerns"
                    className="pressable inline-flex items-center justify-center rounded-md border border-[#38485D] px-8 py-4 text-[14px] leading-5 font-medium tracking-[0.2px] text-[#F4F0E8] transition-colors duration-150 hover:border-[#B98256] hover:text-white"
                  >
                    Track Reported Concerns
                  </Link>
                </>
              ) : (
                <>
                  <Link
                    href={ctaBlock.ctaHref}
                    className="pressable inline-flex items-center justify-center rounded-md bg-[#B98256] px-12 py-4 text-[14px] leading-5 font-medium tracking-[0.2px] text-[#142438] transition-colors duration-150 hover:bg-[#83542C] hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B98256]"
                  >
                    {ctaBlock.ctaLabel}
                  </Link>
                  <Link
                    href={ctaBlock.secondaryCtaHref}
                    className="pressable inline-flex items-center justify-center rounded-md border border-[#38485D] px-8 py-4 text-[14px] leading-5 font-medium tracking-[0.2px] text-[#F4F0E8] transition-colors duration-150 hover:border-[#B98256] hover:text-white"
                  >
                    {ctaBlock.secondaryCtaLabel}
                  </Link>
                </>
              )}
            </div>
          </motion.div>

          <motion.div
            variants={editorialMedia}
            className="group overflow-hidden rounded-md border border-[#38485D] bg-[#0B1C30] p-2 lg:col-span-5"
          >
            <img
              src={ctaBlock.imageUrl}
              alt={ctaBlock.imageAlt}
              className="media-zoom aspect-[4/3] w-full rounded-md object-cover"
            />
          </motion.div>
        </motion.div>
      </section>
    </>
  );
}
