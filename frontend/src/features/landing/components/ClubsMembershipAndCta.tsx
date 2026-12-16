'use client';

import { motion, useReducedMotion } from 'framer-motion';
import { fadeUp } from '@/features/landing/union-data';
import { useUnionBlock } from '@/features/landing/useUnionContent';

const DEFAULT_CLUBS_MEMBERSHIP = {
  eyebrow: 'MEMBERSHIP',
  headline: 'Your next community starts here.',
  meta: {
    items: [
      {
        id: 'step-1',
        tag: 'Step 1',
        title: 'Discover an organization',
        description: 'Browse registered clubs by discipline, campus, or shared creative interest.',
      },
      {
        id: 'step-2',
        tag: 'Step 2',
        title: 'Explore its activities and requirements',
        description:
          'Open any organization profile to review meeting schedules, leadership contacts, and membership criteria.',
      },
      {
        id: 'step-3',
        tag: 'Step 3',
        title: 'Submit a membership request',
        description:
          'Send your student ID and interest note directly to the club coordinator for onboarding.',
      },
    ],
  },
};

export function ClubsMembershipAndCta() {
  const reduceMotion = useReducedMotion();
  const membershipBlock = useUnionBlock('community-clubs', 'membership', DEFAULT_CLUBS_MEMBERSHIP);
  const joinSteps = (membershipBlock.meta?.items ?? DEFAULT_CLUBS_MEMBERSHIP.meta.items).map(
    (item, idx) => ({
      step: item.tag || `Step ${idx + 1}`,
      title: item.title,
      description: item.description || '',
    })
  );

  return (
    <section aria-labelledby="how-to-join-heading" className="border-t border-border bg-card py-16 text-foreground md:py-24">
      <motion.div
        initial={reduceMotion ? false : 'hidden'}
        whileInView="visible"
        viewport={{ once: true, amount: 0.15 }}
        variants={fadeUp}
        className="mx-auto grid max-w-7xl grid-cols-1 items-start gap-8 px-6 md:px-12 lg:grid-cols-12"
      >
        <div className="flex flex-col gap-2 lg:col-span-4">
          <span className="text-[12px] leading-4 font-semibold uppercase tracking-[1.2px] text-[var(--accent-signal-foreground)]">
            {membershipBlock.eyebrow}
          </span>
          <h2
            id="how-to-join-heading"
            className="text-balance text-[28px] leading-[34px] font-medium tracking-[-0.25px] text-foreground md:text-[40px] md:leading-[46px] md:tracking-[-0.5px]"
          >
            {membershipBlock.headline}
          </h2>
        </div>

        <div className="divide-y divide-border border-y border-border lg:col-span-8">
          {joinSteps.map((item) => (
            <div
              key={item.step}
              className="grid grid-cols-1 items-baseline gap-4 py-6 sm:grid-cols-12"
            >
              <span className="text-[12px] leading-4 font-semibold uppercase tracking-[0.8px] text-[var(--accent-signal-foreground)] sm:col-span-2">
                {item.step}
              </span>
              <div className="flex flex-col gap-1 sm:col-span-10">
                <h3 className="text-[20px] leading-7 font-semibold tracking-[-0.1px] text-foreground">
                  {item.title}
                </h3>
                <p className="text-[16px] leading-[26px] text-muted-foreground">{item.description}</p>
              </div>
            </div>
          ))}
        </div>
      </motion.div>
    </section>
  );
}
