'use client';

import { motion, useReducedMotion } from 'framer-motion';
import { fadeUp } from '@/features/landing/union-data';

const JOIN_STEPS = [
  {
    step: 'Step 1',
    title: 'Discover an organization',
    description: 'Browse registered clubs by discipline, campus, or shared creative interest.',
  },
  {
    step: 'Step 2',
    title: 'Explore its activities and requirements',
    description:
      'Open any organization profile to review meeting schedules, leadership contacts, and membership criteria.',
  },
  {
    step: 'Step 3',
    title: 'Submit a membership request',
    description:
      'Send your student ID and interest note directly to the club coordinator for onboarding.',
  },
];

interface ClubsMembershipAndCtaProps {
  onOpenRegister: () => void;
}

export function ClubsMembershipAndCta({ onOpenRegister }: ClubsMembershipAndCtaProps) {
  const reduceMotion = useReducedMotion();

  return (
    <>
      {/* D. How to Join (Pure White) */}
      <section aria-labelledby="how-to-join-heading" className="bg-white py-16 text-[#142438] md:py-24">
        <motion.div
          initial={reduceMotion ? false : 'hidden'}
          whileInView="visible"
          viewport={{ once: true, amount: 0.15 }}
          variants={fadeUp}
          className="mx-auto grid max-w-7xl grid-cols-1 items-start gap-8 px-6 md:px-12 lg:grid-cols-12"
        >
          <div className="flex flex-col gap-2 lg:col-span-4">
            <span className="text-[12px] leading-4 font-semibold uppercase tracking-[1.2px] text-[#83542C]">
              MEMBERSHIP
            </span>
            <h2
              id="how-to-join-heading"
              className="font-display text-balance text-[28px] leading-[34px] font-medium tracking-[-0.25px] text-[#142438] md:text-[40px] md:leading-[46px] md:tracking-[-0.5px]"
            >
              Your next community starts here.
            </h2>
          </div>

          <div className="divide-y divide-[#E6E2DA] border-y border-[#E6E2DA] lg:col-span-8">
            {JOIN_STEPS.map((item) => (
              <div
                key={item.step}
                className="grid grid-cols-1 items-baseline gap-4 py-6 sm:grid-cols-12"
              >
                <span className="text-[12px] leading-4 font-semibold uppercase tracking-[0.8px] text-[#83542C] sm:col-span-2">
                  {item.step}
                </span>
                <div className="flex flex-col gap-1 sm:col-span-10">
                  <h3 className="text-[20px] leading-7 font-semibold tracking-[-0.1px] text-[#142438]">
                    {item.title}
                  </h3>
                  <p className="text-[16px] leading-[26px] text-[#667085]">{item.description}</p>
                </div>
              </div>
            ))}
          </div>
        </motion.div>
      </section>

      {/* E. Register an Organization (Midnight Ink) */}
      <section
        id="register-org"
        aria-labelledby="register-org-heading"
        className="border-t border-[#38485D] bg-[#142438] py-24 text-white md:py-32"
      >
        <motion.div
          initial={reduceMotion ? false : 'hidden'}
          whileInView="visible"
          viewport={{ once: true, amount: 0.2 }}
          variants={fadeUp}
          className="mx-auto grid max-w-5xl grid-cols-1 items-center gap-8 px-6 md:px-12 lg:grid-cols-12"
        >
          <div className="flex flex-col gap-4 lg:col-span-8">
            <span className="text-[12px] leading-4 font-semibold uppercase tracking-[1.2px] text-[#B98256]">
              NEW COMMUNITIES
            </span>
            <h2
              id="register-org-heading"
              className="font-display text-balance text-[30px] leading-[36px] font-medium tracking-[-0.4px] text-white md:text-[48px] md:leading-[54px] md:tracking-[-0.75px]"
            >
              Have an idea for a new community?
            </h2>
            <p className="text-pretty text-[18px] leading-[28px] text-[#F4F0E8]">
              Submit a founding charter with at least ten interested students and a proposed faculty
              advisor. The Student Union Clubs &amp; Societies Committee reviews proposals within
              two academic weeks.
            </p>
          </div>

          <div className="flex lg:col-span-4 lg:justify-end">
            <button
              type="button"
              onClick={onOpenRegister}
              className="pressable inline-flex items-center justify-center rounded-[2px] bg-[#B98256] px-8 py-4 text-[14px] leading-5 font-medium tracking-[0.2px] text-[#142438] transition-colors duration-150 hover:bg-[#83542C] hover:text-white cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B98256]"
            >
              Register Your Organization
            </button>
          </div>
        </motion.div>
      </section>
    </>
  );
}
