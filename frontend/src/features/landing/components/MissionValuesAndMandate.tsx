'use client';

import { motion, useReducedMotion } from 'framer-motion';
import { fadeUp } from '@/features/landing/union-data';
import { useUnionBlock } from '@/features/landing/useUnionContent';

const CORE_VALUES = [
  { title: 'Representation', accent: true },
  { title: 'Transparency', accent: true },
  { title: 'Inclusion', accent: true },
  { title: 'Accountability', accent: false },
  { title: 'Leadership', accent: false },
  { title: 'Collaboration', accent: false },
];

const MANDATE_ITEMS = [
  {
    title: 'Student representation',
    description:
      'Advocating for student perspectives within university senate, faculty boards, and campus committees.',
  },
  {
    title: 'Student welfare and support',
    description:
      'Monitoring residential life, dining services, health access, and everyday campus wellbeing.',
  },
  {
    title: 'Community development',
    description:
      'Supporting student-led clubs, cultural associations, and peer networks across every campus.',
  },
  {
    title: 'Leadership and participation',
    description:
      'Encouraging democratic participation, transparent elections, and civic responsibility.',
  },
  {
    title: 'Student opportunities',
    description:
      'Connecting students with scholarships, internships, competitions, and skill-building programs.',
  },
  {
    title: 'Communication and advocacy',
    description:
      'Maintaining open channels for official notices, issue reporting, and transparent council updates.',
  },
];

const DEFAULT_ABOUT_MISSION = {
  eyebrow: 'MISSION',
  headline:
    'Represent student interests and advocate for an inclusive, supportive university environment.',
  subheadline: 'Build a connected, empowered and engaged student community.',
  body: 'Six principles guiding every council decision, student service, and campus partnership.',
  meta: {
    items: CORE_VALUES.map((v, idx) => ({
      id: `val-${idx + 1}`,
      title: v.title,
      tag: v.accent ? 'accent' : '',
    })),
  },
};

const DEFAULT_ABOUT_STAND_FOR = {
  eyebrow: 'WHAT WE STAND FOR',
  headline: 'Our mandate across campus life.',
  imageUrl: '/images/union/about-stand-for.jpg',
  imageAlt: 'Students collaborating on campus initiatives',
  meta: {
    items: MANDATE_ITEMS.map((m, idx) => ({
      id: `mand-${idx + 1}`,
      title: m.title,
      description: m.description,
    })),
  },
};

export function MissionValuesAndMandate() {
  const reduceMotion = useReducedMotion();
  const missionBlock = useUnionBlock('about', 'mission', DEFAULT_ABOUT_MISSION);
  const standForBlock = useUnionBlock('about', 'stand-for', DEFAULT_ABOUT_STAND_FOR);
  const coreValues = (missionBlock.meta?.items ?? DEFAULT_ABOUT_MISSION.meta.items).map(
    (item, idx) => ({
      title: item.title,
      accent: item.tag === 'accent' || idx < 3,
    })
  );
  const mandateItems = (standForBlock.meta?.items ?? DEFAULT_ABOUT_STAND_FOR.meta.items).map(
    (item, idx) => ({
      title: item.title,
      description: item.description || MANDATE_ITEMS[idx % MANDATE_ITEMS.length].description,
    })
  );

  return (
    <>
      {/* 4. Mission, Vision and Values (Midnight Ink) */}
      <section
        id="mission-vision-values"
        aria-labelledby="mission-heading"
        className="bg-[#09090D] py-16 text-white md:py-24"
      >
        <motion.div
          initial={reduceMotion ? false : 'hidden'}
          whileInView="visible"
          viewport={{ once: true, amount: 0.15 }}
          variants={fadeUp}
          className="mx-auto max-w-7xl px-6 md:px-12"
        >
          <div className="grid grid-cols-1 gap-8 border-b border-white/10 pb-12 lg:grid-cols-12">
            {/* Mission Block */}
            <article className="flex flex-col gap-4 lg:col-span-6 lg:border-r lg:border-white/10 lg:pr-8">
              <span className="text-[12px] leading-4 font-semibold uppercase tracking-[1.2px] text-[var(--accent-signal)]">
                {missionBlock.eyebrow}
              </span>
              <h2
                id="mission-heading"
                className="text-balance text-[24px] leading-[30px] font-medium tracking-[-0.2px] text-white md:text-[32px] md:leading-[38px] md:tracking-[-0.25px]"
              >
                {missionBlock.headline}
              </h2>
            </article>

            {/* Vision Block */}
            <article className="flex flex-col gap-4 lg:col-span-6 lg:pl-8">
              <span className="text-[12px] leading-4 font-semibold uppercase tracking-[1.2px] text-[var(--accent-signal)]">
                VISION
              </span>
              <h2 className="text-balance text-[24px] leading-[30px] font-medium tracking-[-0.2px] text-white md:text-[32px] md:leading-[38px] md:tracking-[-0.25px]">
                {missionBlock.subheadline}
              </h2>
            </article>
          </div>

          {/* Core Values Block */}
          <div className="grid grid-cols-1 items-start gap-8 pt-12 lg:grid-cols-12">
            <div className="flex flex-col gap-2 lg:col-span-4">
              <span className="text-[12px] leading-4 font-semibold uppercase tracking-[1.2px] text-[var(--accent-signal)]">
                CORE VALUES
              </span>
              <p className="text-pretty text-[16px] leading-[26px] text-zinc-100">
                {missionBlock.body}
              </p>
            </div>

            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 md:grid-cols-3 lg:col-span-8">
              {coreValues.map((val) => (
                <div
                  key={val.title}
                  className={`border-t pt-4 transition-colors duration-150 hover:border-[var(--accent-signal)] ${
                    val.accent ? 'border-[var(--accent-signal)]' : 'border-white/10'
                  }`}
                >
                  <h3 className="text-[24px] leading-[30px] font-medium tracking-[-0.15px] text-white">
                    {val.title}
                  </h3>
                </div>
              ))}
            </div>
          </div>
        </motion.div>
      </section>

      {/* 5. What We Stand For (Warm Ivory Asymmetric) */}
      <section
        id="what-we-stand-for"
        aria-labelledby="stand-for-heading"
        className="bg-background py-16 text-foreground md:py-24"
      >
        <motion.div
          initial={reduceMotion ? false : 'hidden'}
          whileInView="visible"
          viewport={{ once: true, amount: 0.15 }}
          variants={fadeUp}
          className="mx-auto grid max-w-7xl grid-cols-1 items-start gap-8 px-6 md:px-12 lg:grid-cols-12 lg:gap-12"
        >
          <div className="flex flex-col gap-6 lg:col-span-5">
            <span className="text-[12px] leading-4 font-semibold uppercase tracking-[1.2px] text-[var(--accent-signal-foreground)]">
              {standForBlock.eyebrow}
            </span>
            <h2
              id="stand-for-heading"
              className="text-balance text-[28px] leading-[34px] font-medium tracking-[-0.25px] text-foreground md:text-[40px] md:leading-[46px] md:tracking-[-0.5px]"
            >
              {standForBlock.headline}
            </h2>
            <figure className="group mt-2 overflow-hidden rounded-md">
              <img
                src={standForBlock.imageUrl}
                alt={standForBlock.imageAlt}
                className="aspect-[4/3] w-full object-cover transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-105"
              />
            </figure>
          </div>

          <div className="divide-y divide-border border-y border-border lg:col-span-7">
            {mandateItems.map((item) => (
              <div key={item.title} className="flex flex-col gap-1.5 py-6">
                <h3 className="text-[20px] leading-7 font-semibold tracking-[-0.1px] text-foreground">
                  {item.title}
                </h3>
                <p className="text-[16px] leading-[26px] text-muted-foreground">{item.description}</p>
              </div>
            ))}
          </div>
        </motion.div>
      </section>
    </>
  );
}
