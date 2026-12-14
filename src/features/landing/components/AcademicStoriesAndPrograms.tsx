'use client';

import Link from 'next/link';
import { motion, useReducedMotion } from 'framer-motion';
import { fadeUp } from '@/features/landing/union-data';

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

interface AcademicStoriesAndProgramsProps {
  onOpenInitiative: (prefillTitle?: string) => void;
}

export function AcademicStoriesAndPrograms({
  onOpenInitiative,
}: AcademicStoriesAndProgramsProps) {
  const reduceMotion = useReducedMotion();

  return (
    <>
      {/* C. Featured Innovation Stories (Midnight Ink Editorial Magazine Band) */}
      <section
        aria-labelledby="innovation-stories-heading"
        className="bg-[#142438] py-16 text-white md:py-24"
      >
        <motion.div
          initial={reduceMotion ? false : 'hidden'}
          whileInView="visible"
          viewport={{ once: true, amount: 0.15 }}
          variants={fadeUp}
          className="mx-auto max-w-7xl px-6 md:px-12"
        >
          <div className="mb-12 flex max-w-2xl flex-col gap-2">
            <span className="text-[12px] leading-4 font-semibold uppercase tracking-[1.2px] text-[#B98256]">
              FEATURED INNOVATION STORIES
            </span>
            <h2
              id="innovation-stories-heading"
              className="font-display text-balance text-[28px] leading-[34px] font-medium tracking-[-0.25px] text-white md:text-[40px] md:leading-[46px] md:tracking-[-0.5px]"
            >
              Ideas taking shape on campus.
            </h2>
            <p className="text-pretty text-[16px] leading-[26px] text-[#F4F0E8]">
              Student-engineered prototypes, campus research circles, and national competition
              milestones across Arba Minch University.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
            <article className="flex flex-col gap-3 border-t border-[#B98256] pt-6 lg:col-span-6">
              <span className="text-[12px] leading-4 font-semibold uppercase tracking-[1.2px] text-[#B98256]">
                Student Project · Water &amp; IoT
              </span>
              <h3 className="font-display text-[24px] leading-[30px] font-medium tracking-[-0.2px] text-white md:text-[32px] md:leading-[38px] md:tracking-[-0.25px]">
                Lake Chamo Smart Hydrology &amp; River-Level Sensor Network
              </h3>
              <p className="text-[16px] leading-[26px] text-[#F4F0E8]/80">
                Built by Civil &amp; Electrical Engineering undergraduates at Main Campus, deploying
                low-cost solar telemetry nodes to help local agricultural cooperatives monitor
                seasonal water flow.
              </p>
            </article>

            <div className="divide-y divide-[#38485D] border-t border-[#38485D] lg:col-span-6">
              <article className="flex flex-col gap-1.5 py-6">
                <span className="text-[12px] leading-4 font-semibold uppercase tracking-[1.2px] text-[#B98256]">
                  Student Startup · AgriTech
                </span>
                <h3 className="text-[20px] leading-7 font-semibold tracking-[-0.1px] text-white">
                  Nech Sar Solar Cold-Chain Produce Telemetry
                </h3>
                <p className="text-[14px] leading-[22px] text-[#F4F0E8]/80">
                  Student-founded venture incubated at the AMU Innovation Hub, reducing post-harvest
                  spoilage for regional fruit growers through mobile sensor alerts.
                </p>
              </article>

              <article className="flex flex-col gap-1.5 py-6">
                <span className="text-[12px] leading-4 font-semibold uppercase tracking-[1.2px] text-[#B98256]">
                  Academic Competition · National Recognition
                </span>
                <h3 className="text-[20px] leading-7 font-semibold tracking-[-0.1px] text-white">
                  1st Place — Inter-University Rift Valley Climate Hackathon
                </h3>
                <p className="text-[14px] leading-[22px] text-[#F4F0E8]/80">
                  Cross-faculty Software Engineering and Hydrology team recognized for an open-data
                  campus water conservation dashboard.
                </p>
              </article>
            </div>
          </div>
        </motion.div>
      </section>

      {/* D. Competitions & Opportunities (Pure White) */}
      <section
        aria-labelledby="competitions-heading"
        className="bg-white py-16 text-[#142438] md:py-24"
      >
        <motion.div
          initial={reduceMotion ? false : 'hidden'}
          whileInView="visible"
          viewport={{ once: true, amount: 0.15 }}
          variants={fadeUp}
          className="mx-auto grid max-w-7xl grid-cols-1 items-start gap-8 px-6 md:px-12 lg:grid-cols-12"
        >
          <div className="flex flex-col gap-4 lg:col-span-5">
            <span className="text-[12px] leading-4 font-semibold uppercase tracking-[1.2px] text-[#364B41]">
              COMPETITIONS &amp; PROGRAMS
            </span>
            <h2
              id="competitions-heading"
              className="font-display text-balance text-[28px] leading-[34px] font-medium tracking-[-0.25px] text-[#142438] md:text-[40px] md:leading-[46px] md:tracking-[-0.5px]"
            >
              Put your curiosity to work.
            </h2>
            <p className="text-pretty text-[16px] leading-[26px] text-[#667085]">
              Year-round hackathons, research symposia, and entrepreneurship workshops open to all
              AMU students.
            </p>
            <div className="pt-2">
              <Link
                href="/#opportunities"
                className="pressable inline-flex items-center justify-center rounded-[2px] border border-[#142438] px-6 py-4 text-[14px] leading-5 font-medium tracking-[0.2px] text-[#142438] transition-colors duration-150 hover:bg-[#142438] hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#142438]"
              >
                Explore Opportunities
              </Link>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:col-span-7">
            {PROGRAMS.map((item) => (
              <div key={item.title} className="border-t border-[#E6E2DA] pt-4">
                <h3 className="text-[16px] leading-6 font-semibold text-[#142438]">{item.title}</h3>
                <p className="mt-1 text-[14px] leading-[22px] text-[#667085]">{item.description}</p>
              </div>
            ))}
          </div>
        </motion.div>
      </section>

      {/* E. Join or Start a Community (Midnight Ink) */}
      <section
        id="start-initiative"
        aria-labelledby="start-initiative-heading"
        className="border-t border-[#38485D] bg-[#142438] py-24 text-white md:py-32"
      >
        <motion.div
          initial={reduceMotion ? false : 'hidden'}
          whileInView="visible"
          viewport={{ once: true, amount: 0.2 }}
          variants={fadeUp}
          className="mx-auto flex max-w-5xl flex-col items-center gap-6 px-6 text-center md:px-12"
        >
          <span className="h-px w-12 bg-[#B98256]" aria-hidden="true" />
          <h2
            id="start-initiative-heading"
            className="font-display text-balance text-[30px] leading-[36px] font-medium tracking-[-0.4px] text-white md:text-[48px] md:leading-[54px] md:tracking-[-0.75px]"
          >
            Your next big idea starts with a community.
          </h2>
          <div className="flex flex-wrap items-center justify-center gap-4 pt-2">
            <Link
              href="/#community"
              className="pressable inline-flex items-center justify-center rounded-[2px] bg-[#B98256] px-8 py-4 text-[14px] leading-5 font-medium tracking-[0.2px] text-[#142438] transition-colors duration-150 hover:bg-[#83542C] hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B98256]"
            >
              Explore Existing Organizations
            </Link>
            <button
              type="button"
              onClick={() => onOpenInitiative()}
              className="pressable inline-flex items-center justify-center rounded-[2px] border border-[#F4F0E8] px-8 py-4 text-[14px] leading-5 font-medium tracking-[0.2px] text-white transition-colors duration-150 hover:bg-white hover:text-[#142438] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F4F0E8]"
            >
              Register an Innovation Initiative
            </button>
          </div>
        </motion.div>
      </section>
    </>
  );
}
