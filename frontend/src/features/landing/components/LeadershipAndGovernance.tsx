'use client';

import { useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { CalendarClock, MapPin, User } from 'lucide-react';
import { fadeUp } from '@/features/landing/union-data';
import { useUnionBlock, useUnionContent } from '@/features/landing/useUnionContent';

const EXECUTIVE_LEADERS = [
  {
    id: 'vp',
    role: 'Vice President',
    name: 'Selamawit Bekele',
    faculty: 'Computer Science & IT',
    initials: 'SB',
    officeHours: 'Tue & Thu · 13:00–15:30',
    room: 'Student Center 204',
  },
  {
    id: 'secretary',
    role: 'General Secretary',
    name: 'Dawit Mekonnen',
    faculty: 'School of Law & Governance',
    initials: 'DM',
    officeHours: 'Mon & Thu · 14:00–16:00',
    room: 'Student Center 202',
  },
  {
    id: 'academic',
    role: 'Academic Affairs',
    name: 'Hanna Girma',
    faculty: 'Architecture & Urban Planning',
    initials: 'HG',
    officeHours: 'Wed & Fri · 10:30–13:00',
    room: 'Student Center 209',
  },
  {
    id: 'welfare',
    role: 'Student Welfare',
    name: 'Yonas Desta',
    faculty: 'College of Medicine & Health',
    initials: 'YD',
    officeHours: 'Mon & Wed · 11:00–13:30',
    room: 'Student Center 207',
  },
];

const UNION_DEPARTMENTS = [
  {
    title: 'Academic & Senate Affairs',
    description:
      'Coordinates faculty delegates, library and curriculum feedback, and academic policy representation.',
  },
  {
    title: 'Student Welfare & Services',
    description:
      'Oversees dormitory, dining, health, and campus facility issue intake and resolution tracking.',
  },
  {
    title: 'Clubs, Culture & Sports',
    description:
      'Supports registered student societies, annual grants, cultural showcases, and inter-college athletics.',
  },
  {
    title: 'Communications & Outreach',
    description:
      'Publishes official notices, council dispatches, and student opportunity announcements.',
  },
];

const DEFAULT_ABOUT_LEADERSHIP = {
  eyebrow: 'LEADERSHIP',
  headline: 'The people behind your voice.',
  ctaLabel: 'Meet Our Leadership',
};

const DEFAULT_ABOUT_DEPARTMENTS = {
  eyebrow: 'GOVERNANCE & STRUCTURE',
  headline: 'Departments and structure.',
  subheadline:
    'The Student Union operates through dedicated executive offices and standing committees chartered to serve every Arba Minch University campus.',
  meta: {
    items: UNION_DEPARTMENTS.map((d, idx) => ({
      id: `dept-${idx + 1}`,
      title: d.title,
      description: d.description,
    })),
  },
};

export function LeadershipAndGovernance() {
  const reduceMotion = useReducedMotion();
  const [showOfficeHours, setShowOfficeHours] = useState(false);
  const { leaders } = useUnionContent();
  const leadershipBlock = useUnionBlock('about', 'leadership', DEFAULT_ABOUT_LEADERSHIP);
  const departmentsBlock = useUnionBlock('about', 'departments', DEFAULT_ABOUT_DEPARTMENTS);
  const departments = (departmentsBlock.meta?.items ?? DEFAULT_ABOUT_DEPARTMENTS.meta.items).map(
    (item, idx) => ({
      title: item.title,
      description: item.description || UNION_DEPARTMENTS[idx % UNION_DEPARTMENTS.length].description,
    })
  );

  const liveFeatured = leaders.length > 0 ? leaders[0] : null;
  const liveOfficers = leaders.length > 1 ? leaders.slice(1) : [];

  return (
    <>
      {/* 6. Leadership Introduction (Pure White) */}
      <section
        id="leadership"
        aria-labelledby="leadership-heading"
        className="bg-white py-16 text-[#142438] md:py-24"
      >
        <motion.div
          initial={reduceMotion ? false : 'hidden'}
          whileInView="visible"
          viewport={{ once: true, amount: 0.12 }}
          variants={fadeUp}
          className="mx-auto max-w-7xl px-6 md:px-12"
        >
          <div className="flex flex-col justify-between gap-6 border-b border-[#E6E2DA] pb-8 md:flex-row md:items-end">
            <div className="flex max-w-2xl flex-col gap-2">
              <span className="text-[12px] leading-4 font-semibold uppercase tracking-[1.2px] text-[#83542C]">
                {leadershipBlock.eyebrow}
              </span>
              <h2
                id="leadership-heading"
                className="font-display text-balance text-[28px] leading-[34px] font-medium tracking-[-0.25px] text-[#142438] md:text-[40px] md:leading-[46px] md:tracking-[-0.5px]"
              >
                {leadershipBlock.headline}
              </h2>
            </div>

            <button
              type="button"
              onClick={() => setShowOfficeHours((prev) => !prev)}
              aria-pressed={showOfficeHours}
              className="pressable inline-flex shrink-0 items-center justify-center rounded-[2px] border border-[#142438] px-6 py-4 text-[14px] leading-5 font-medium tracking-[0.2px] text-[#142438] transition-colors duration-150 hover:bg-[#142438] hover:text-white cursor-pointer"
            >
              {showOfficeHours ? 'Hide Office Hours' : leadershipBlock.ctaLabel}
            </button>
          </div>

          {/* Featured Leadership Profile */}
          <div className="mt-12 grid grid-cols-1 items-center gap-8 border-b border-[#E6E2DA] pb-12 lg:grid-cols-12">
            <div className="lg:col-span-5">
              {liveFeatured?.photoUrl ? (
                <div className="overflow-hidden rounded-[2px] border border-[#E6E2DA] bg-[#F4F0E8]">
                  <img
                    src={liveFeatured.photoUrl}
                    alt={`${liveFeatured.name} — ${liveFeatured.roleTitle}`}
                    className="aspect-[4/5] w-full object-cover"
                  />
                </div>
              ) : (
                <div className="flex aspect-[4/5] flex-col items-center justify-center gap-3 rounded-[2px] border border-[#E6E2DA] bg-[#F4F0E8] p-8 text-center">
                  <div className="flex h-20 w-20 items-center justify-center rounded-full border border-[#B98256] bg-white font-display text-[28px] font-medium text-[#142438]">
                    AT
                  </div>
                  <span className="text-[12px] leading-4 font-semibold uppercase tracking-[0.8px] text-[#83542C]">
                    Executive Council · Term 2026
                  </span>
                  <span className="text-[13px] text-[#223146]">
                    Main Campus Student Center, Suite 201
                  </span>
                </div>
              )}
            </div>

            <div className="flex flex-col gap-4 lg:col-span-7">
              <span className="text-[12px] leading-4 font-semibold uppercase tracking-[1.2px] text-[#83542C]">
                {liveFeatured
                  ? `${liveFeatured.roleTitle} · ${liveFeatured.campus}`
                  : 'Student Union President · Executive Office'}
              </span>
              <h3 className="font-display text-[24px] leading-[30px] font-medium tracking-[-0.2px] text-[#142438] md:text-[32px] md:leading-[38px] md:tracking-[-0.25px]">
                {liveFeatured ? liveFeatured.name : 'Abebe Tadesse'}
              </h3>
              <p className="max-w-prose text-pretty text-[18px] leading-[28px] text-[#223146]">
                {liveFeatured
                  ? liveFeatured.bio
                  : 'A final-year Civil & Water Resource Engineering delegate representing AMU students on the University Senate—focused on transparent campus care, expanded 24-hour study access, and equitable club funding across all six campuses.'}
              </p>
              {showOfficeHours && (
                <div className="mt-2 flex flex-wrap gap-6 border-t border-[#E6E2DA] pt-4 text-[14px] text-[#223146]">
                  <span className="inline-flex items-center gap-2">
                    <CalendarClock className="h-4 w-4 text-[#83542C]" aria-hidden="true" />
                    Mon &amp; Wed · 14:00–16:30
                  </span>
                  <span className="inline-flex items-center gap-2">
                    <MapPin className="h-4 w-4 text-[#83542C]" aria-hidden="true" />
                    Student Center 201
                  </span>
                </div>
              )}
            </div>
          </div>

          {/* Wider Leadership Team Grid */}
          <div className="mt-12 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {liveOfficers.length > 0
              ? liveOfficers.map((leader) => (
                  <article key={leader.id} className="flex flex-col gap-4">
                    <div className="overflow-hidden rounded-[2px] border border-[#E6E2DA] bg-[#F4F0E8]">
                      <img
                        src={leader.photoUrl}
                        alt={`${leader.name} — ${leader.roleTitle}`}
                        className="aspect-[4/5] w-full object-cover"
                      />
                    </div>
                    <div className="flex flex-col gap-1">
                      <span className="text-[12px] leading-4 font-semibold uppercase tracking-[1.2px] text-[#364B41]">
                        {leader.roleTitle}
                      </span>
                      <h3 className="text-[20px] leading-7 font-semibold tracking-[-0.1px] text-[#142438]">
                        {leader.name}
                      </h3>
                      <p className="text-[13px] text-[#223146]">{leader.campus}</p>
                      {showOfficeHours && (
                        <p className="mt-1 text-[13px] text-[#667085]">{leader.bio}</p>
                      )}
                    </div>
                  </article>
                ))
              : EXECUTIVE_LEADERS.map((leader) => (
              <article key={leader.id} className="flex flex-col gap-4">
                <div className="flex aspect-[4/5] flex-col items-center justify-center gap-2 rounded-[2px] border border-[#E6E2DA] bg-[#F4F0E8] p-6 text-center transition-colors duration-150 hover:border-[#B98256]">
                  <div className="flex h-14 w-14 items-center justify-center rounded-full border border-[#E6E2DA] bg-white font-display text-[20px] font-medium text-[#142438]">
                    {leader.initials}
                  </div>
                  <User className="mt-1 h-4 w-4 text-[#83542C]" aria-hidden="true" />
                  <span className="text-[11px] font-medium uppercase tracking-[1px] text-[#223146]">
                    {leader.faculty}
                  </span>
                </div>
                <div className="flex flex-col gap-1">
                  <span className="text-[12px] leading-4 font-semibold uppercase tracking-[1.2px] text-[#364B41]">
                    {leader.role}
                  </span>
                  <h3 className="text-[20px] leading-7 font-semibold tracking-[-0.1px] text-[#142438]">
                    {leader.name}
                  </h3>
                  {showOfficeHours && (
                    <p className="mt-1 text-[13px] leading-5 text-[#667085]">
                      {leader.officeHours} · {leader.room}
                    </p>
                  )}
                </div>
              </article>
            ))}
          </div>
        </motion.div>
      </section>

      {/* 7. Departments and Structure (Warm Ivory) */}
      <section
        id="departments"
        aria-labelledby="departments-heading"
        className="bg-[#F4F0E8] py-16 text-[#142438] md:py-24"
      >
        <motion.div
          initial={reduceMotion ? false : 'hidden'}
          whileInView="visible"
          viewport={{ once: true, amount: 0.15 }}
          variants={fadeUp}
          className="mx-auto grid max-w-7xl grid-cols-1 items-start gap-8 px-6 md:px-12 lg:grid-cols-12"
        >
          <div className="flex flex-col gap-4 lg:col-span-4">
            <span className="text-[12px] leading-4 font-semibold uppercase tracking-[1.2px] text-[#83542C]">
              {departmentsBlock.eyebrow}
            </span>
            <h2
              id="departments-heading"
              className="font-display text-balance text-[28px] leading-[34px] font-medium tracking-[-0.25px] text-[#142438] md:text-[40px] md:leading-[46px] md:tracking-[-0.5px]"
            >
              {departmentsBlock.headline}
            </h2>
            <p className="text-pretty text-[16px] leading-[26px] text-[#223146]">
              {departmentsBlock.subheadline}
            </p>
          </div>

          <div className="divide-y divide-[#E6E2DA] border-y border-[#E6E2DA] lg:col-span-8">
            {departments.map((dept) => (
              <div
                key={dept.title}
                className="grid grid-cols-1 items-baseline gap-4 py-6 sm:grid-cols-12"
              >
                <h3 className="text-[20px] leading-7 font-semibold tracking-[-0.1px] text-[#142438] sm:col-span-5">
                  {dept.title}
                </h3>
                <p className="text-[14px] leading-[22px] text-[#223146] sm:col-span-7">
                  {dept.description}
                </p>
              </div>
            ))}
          </div>
        </motion.div>
      </section>
    </>
  );
}
