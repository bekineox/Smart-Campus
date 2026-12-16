'use client';

import Link from 'next/link';
import { motion, useReducedMotion } from 'framer-motion';
import { fadeUp } from '@/features/landing/union-data';
import { useUnionBlock } from '@/features/landing/useUnionContent';

const PROGRAMS = [
  {
    title: 'Hackathons',
    description: '48-hour software and civic technology build sprints.',
  },
  {
    title: 'Research competitions',
    description: 'Annual undergraduate paper and poster presentations.',
  },
  {
    title: 'Academic challenges',
    description: 'Inter-college quizzes, moot courts, and case debates.',
  },
  {
    title: 'Innovation workshops',
    description: 'Hands-on CAD, data science, and prototyping clinics.',
  },
  {
    title: 'Entrepreneurship programs',
    description: 'Venture validation, pitch coaching, and seed mentorship.',
  },
  {
    title: 'Technology events',
    description: 'Guest lectures, demo days, and engineering showcases.',
  },
];

const DEFAULT_ACAD_STORIES = {
  eyebrow: 'FEATURED INNOVATION STORIES',
  headline: 'Ideas taking shape on campus.',
  subheadline:
    'Student-engineered prototypes, campus research circles, and national competition milestones across Arba Minch University.',
  meta: {
    items: [
      {
        id: 'acad-story-1',
        tag: 'Student Project · Water & IoT',
        title: 'Lake Chamo Smart Hydrology & River-Level Sensor Network',
        description:
          'Built by Civil & Electrical Engineering undergraduates at Main Campus, deploying low-cost solar telemetry nodes to help local agricultural cooperatives monitor seasonal water flow.',
      },
      {
        id: 'acad-story-2',
        tag: 'Student Startup · AgriTech',
        title: 'Nech Sar Solar Cold-Chain Produce Telemetry',
        description:
          'Student-founded venture incubated at the AMU Innovation Hub, reducing post-harvest spoilage for regional fruit growers through mobile sensor alerts.',
      },
      {
        id: 'acad-story-3',
        tag: 'Academic Competition · National Recognition',
        title: '1st Place — Inter-University Rift Valley Climate Hackathon',
        description:
          'Cross-faculty Software Engineering and Hydrology team recognized for an open-data campus water conservation dashboard.',
      },
    ],
  },
};

const DEFAULT_ACAD_COMPETITIONS = {
  eyebrow: 'COMPETITIONS & PROGRAMS',
  headline: 'Put your curiosity to work.',
  subheadline:
    'Year-round hackathons, research symposia, and entrepreneurship workshops open to all AMU students.',
  ctaLabel: 'Explore Opportunities',
  ctaHref: '/#opportunities',
  meta: {
    items: PROGRAMS.map((p, idx) => ({
      id: `prog-${idx + 1}`,
      title: p.title,
      description: p.description,
    })),
  },
};

const DEFAULT_ACAD_CTA = {
  headline: 'Your next big idea starts with a community.',
  ctaLabel: 'Explore Existing Organizations',
  ctaHref: '/#community',
};

interface AcademicStoriesAndProgramsProps {
  onOpenInitiative: (prefillTitle?: string) => void;
}

export function AcademicStoriesAndPrograms({
  onOpenInitiative,
}: AcademicStoriesAndProgramsProps) {
  const reduceMotion = useReducedMotion();
  const storiesBlock = useUnionBlock('community-academic', 'stories', DEFAULT_ACAD_STORIES);
  const competitionsBlock = useUnionBlock('community-academic', 'competitions', DEFAULT_ACAD_COMPETITIONS);
  const ctaBlock = useUnionBlock('community-academic', 'cta', DEFAULT_ACAD_CTA);
  const storyItems = storiesBlock.meta?.items ?? DEFAULT_ACAD_STORIES.meta.items;
  const leadStory = storyItems[0] ?? DEFAULT_ACAD_STORIES.meta.items[0];
  const sideStories = storyItems.slice(1);
  const programItems = competitionsBlock.meta?.items ?? DEFAULT_ACAD_COMPETITIONS.meta.items;

  return (
    <>
      {/* C. Featured Innovation Stories (Midnight Ink Editorial Magazine Band) */}
      <section
        aria-labelledby="innovation-stories-heading"
        className="bg-[#09090D] py-16 text-white md:py-24"
      >
        <motion.div
          initial={reduceMotion ? false : 'hidden'}
          whileInView="visible"
          viewport={{ once: true, amount: 0.15 }}
          variants={fadeUp}
          className="mx-auto max-w-7xl px-6 md:px-12"
        >
          <div className="mb-12 flex max-w-2xl flex-col gap-2">
            <span className="text-[12px] leading-4 font-semibold uppercase tracking-[1.2px] text-[var(--accent-signal)]">
              {storiesBlock.eyebrow}
            </span>
            <h2
              id="innovation-stories-heading"
              className="text-balance text-[28px] leading-[34px] font-medium tracking-[-0.25px] text-white md:text-[40px] md:leading-[46px] md:tracking-[-0.5px]"
            >
              {storiesBlock.headline}
            </h2>
            <p className="text-pretty text-[16px] leading-[26px] text-zinc-100">
              {storiesBlock.subheadline}
            </p>
          </div>

          <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
            <article className="flex flex-col gap-3 border-t border-[var(--accent-signal)] pt-6 lg:col-span-6">
              <span className="text-[12px] leading-4 font-semibold uppercase tracking-[1.2px] text-[var(--accent-signal)]">
                {leadStory.tag}
              </span>
              <h3 className="text-[24px] leading-[30px] font-medium tracking-[-0.2px] text-white md:text-[32px] md:leading-[38px] md:tracking-[-0.25px]">
                {leadStory.title}
              </h3>
              <p className="text-[16px] leading-[26px] text-zinc-300">
                {leadStory.description}
              </p>
            </article>

            <div className="divide-y divide-white/10 border-t border-white/10 lg:col-span-6">
              {sideStories.map((story) => (
                <article key={story.id} className="flex flex-col gap-1.5 py-6">
                  <span className="text-[12px] leading-4 font-semibold uppercase tracking-[1.2px] text-[var(--accent-signal)]">
                    {story.tag}
                  </span>
                  <h3 className="text-[20px] leading-7 font-semibold tracking-[-0.1px] text-white">
                    {story.title}
                  </h3>
                  <p className="text-[14px] leading-[22px] text-zinc-300">
                    {story.description}
                  </p>
                </article>
              ))}
            </div>
          </div>
        </motion.div>
      </section>

      {/* D. Competitions & Opportunities (Pure White) */}
      <section
        aria-labelledby="competitions-heading"
        className="border-t border-border bg-card py-16 text-foreground md:py-24"
      >
        <motion.div
          initial={reduceMotion ? false : 'hidden'}
          whileInView="visible"
          viewport={{ once: true, amount: 0.15 }}
          variants={fadeUp}
          className="mx-auto grid max-w-7xl grid-cols-1 items-start gap-8 px-6 md:px-12 lg:grid-cols-12"
        >
          <div className="flex flex-col gap-4 lg:col-span-5">
            <span className="text-[12px] leading-4 font-semibold uppercase tracking-[1.2px] text-[var(--accent-signal-foreground)]">
              {competitionsBlock.eyebrow}
            </span>
            <h2
              id="competitions-heading"
              className="text-balance text-[28px] leading-[34px] font-medium tracking-[-0.25px] text-foreground md:text-[40px] md:leading-[46px] md:tracking-[-0.5px]"
            >
              {competitionsBlock.headline}
            </h2>
            <p className="text-pretty text-[16px] leading-[26px] text-muted-foreground">
              {competitionsBlock.subheadline}
            </p>
            <div className="pt-2">
              <Link
                href={competitionsBlock.ctaHref}
                className="pressable inline-flex items-center justify-center rounded-md border border-foreground/25 px-6 py-4 text-[14px] leading-5 font-medium tracking-[0.2px] text-foreground transition-colors duration-150 hover:bg-primary hover:text-primary-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                {competitionsBlock.ctaLabel}
              </Link>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:col-span-7">
            {programItems.map((item) => (
              <div key={item.id} className="border-t border-border pt-4">
                <h3 className="text-[16px] leading-6 font-semibold text-foreground">{item.title}</h3>
                <p className="mt-1 text-[14px] leading-[22px] text-muted-foreground">{item.description}</p>
              </div>
            ))}
          </div>
        </motion.div>
      </section>

      {/* E. Join or Start a Community (Midnight Ink) */}
      <section
        id="start-initiative"
        aria-labelledby="start-initiative-heading"
        className="border-t border-white/10 bg-[#09090D] py-24 text-white md:py-32"
      >
        <motion.div
          initial={reduceMotion ? false : 'hidden'}
          whileInView="visible"
          viewport={{ once: true, amount: 0.2 }}
          variants={fadeUp}
          className="mx-auto flex max-w-5xl flex-col items-center gap-6 px-6 text-center md:px-12"
        >
          <span className="h-px w-12 bg-[var(--accent-signal)]" aria-hidden="true" />
          <h2
            id="start-initiative-heading"
            className="text-balance text-[30px] leading-[36px] font-medium tracking-[-0.4px] text-white md:text-[48px] md:leading-[54px] md:tracking-[-0.75px]"
          >
            {ctaBlock.headline}
          </h2>
          <div className="flex flex-wrap items-center justify-center gap-4 pt-2">
            <Link
              href={ctaBlock.ctaHref}
              className="pressable inline-flex items-center justify-center rounded-md bg-primary px-8 py-4 text-[14px] leading-5 font-medium tracking-[0.2px] text-primary-foreground transition-colors duration-150 hover:bg-[var(--primary-hover)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-signal)]"
            >
              {ctaBlock.ctaLabel}
            </Link>
            <button
              type="button"
              onClick={() => onOpenInitiative()}
              className="pressable inline-flex items-center justify-center rounded-md border border-white/25 px-8 py-4 text-[14px] leading-5 font-medium tracking-[0.2px] text-white transition-colors duration-150 hover:bg-white hover:text-foreground cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F4F5F7]"
            >
              Register an Innovation Initiative
            </button>
          </div>
        </motion.div>
      </section>
    </>
  );
}
