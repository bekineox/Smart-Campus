'use client';

import React, { useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { AlertTriangle, ArrowRight, CheckCircle2, Clock, ShieldCheck } from 'lucide-react';
import {
  FALLBACK_PUBLIC_ADVISORIES,
  INTAKE_CATEGORY_GUIDES,
} from '../services-data';
import { useUnionBlock } from '../useUnionContent';
import { usePublicOverview } from '../usePublicOverview';
import { getNextTabIndex } from '../url-query-helpers';

const DEFAULT_REPORT_TRIAGE = {
  eyebrow: 'Campus Care Triage · /services/report-issue',
  headline: 'Route your concern to the right team.',
  subheadline: 'From student intake to verified fix.',
  meta: {
    calloutTitle: 'After-Hours Urgent Dormitory & Campus Safety Escalation',
    calloutDescription:
      'For urgent electrical sparks, major pipe bursts, or security risks outside office hours, contact Main Gate Duty Desk directly or file an Urgent-priority report.',
    items: [
      {
        id: 'step-01',
        tag: '01',
        title: 'Select category & location',
        description:
          'Pinpoint your campus, dormitory block, lecture hall, or outdoor zone—or scan a building QR sticker.',
      },
      {
        id: 'step-02',
        tag: '02',
        title: 'Automatic department routing',
        description:
          'Campus Care routes your ticket directly to Water, Electrical, Estates, ICT, or Welfare units with SLA tracking.',
      },
      {
        id: 'step-03',
        tag: '03',
        title: 'Student-verified closure',
        description:
          'Maintenance teams upload completion notes and after-photos before your concern closes transparently.',
      },
    ],
  },
};

export function ReportIssuePreTriage() {
  const triageBlock = useUnionBlock('services-report', 'triage', DEFAULT_REPORT_TRIAGE);
  const dispatchSteps = (triageBlock.meta?.items ?? DEFAULT_REPORT_TRIAGE.meta.items).map(
    (item, idx) => ({
      step: item.tag || `0${idx + 1}`,
      title: item.title,
      description: item.description || '',
    })
  );
  const [selectedCategoryId, setSelectedCategoryId] = useState<string>(INTAKE_CATEGORY_GUIDES[0].id);
  const tabRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const overview = usePublicOverview();
  const hasLiveFeed = overview.hasLiveData;
  const advisories =
    overview.advisories.length > 0 ? overview.advisories : FALLBACK_PUBLIC_ADVISORIES;

  const openCountForCategory = useMemo(() => {
    if (!overview.issues.length) return 0;
    return overview.issues.filter(
      (issue) =>
        issue.category.toUpperCase() === selectedCategoryId.toUpperCase() &&
        issue.status.toUpperCase() !== 'RESOLVED'
    ).length;
  }, [overview.issues, selectedCategoryId]);

  const selectedGuide =
    INTAKE_CATEGORY_GUIDES.find((g) => g.id === selectedCategoryId) ?? INTAKE_CATEGORY_GUIDES[0];

  return (
    <>
      {/* SECTION B — LIVE ADVISORIES & ROUTING TRIAGE (WARM IVORY) */}
      <section
        id="triage-guide"
        aria-labelledby="triage-guide-heading"
        className="border-b border-[#E6E2DA] bg-[#F4F0E8] py-16 text-[#142438] md:py-24"
      >
        <div className="mx-auto max-w-7xl px-6 md:px-12">
          <div className="mb-10 flex flex-col justify-between gap-4 border-b border-[#E6E2DA] pb-8 md:flex-row md:items-end">
            <div className="max-w-2xl">
              <span className="text-[12px] font-semibold uppercase tracking-[1.2px] text-[#83542C]">
                {triageBlock.eyebrow}
              </span>
              <h2
                id="triage-guide-heading"
                className="mt-1.5 text-[28px] leading-[34px] font-medium tracking-[-0.015em] text-[#142438] md:text-[40px] md:leading-[46px]"
              >
                {triageBlock.headline}
              </h2>
            </div>

            <Link
              href="/services/track-concerns"
              className="icon-nudge inline-flex items-center gap-1.5 text-[14px] font-medium text-[#142438] underline decoration-[#B98256] underline-offset-4 hover:text-[#83542C]"
            >
              <span>Check existing open reports first</span>
              <ArrowRight className="h-4 w-4 transition-transform" aria-hidden="true" />
            </Link>
          </div>

          <div className="grid grid-cols-1 items-start gap-8 lg:grid-cols-12">
            {/* Category Routing Selector (7 cols) */}
            <div className="flex flex-col gap-6 lg:col-span-7">
              <div
                role="tablist"
                aria-label="Campus issue categories"
                className="grid grid-cols-1 gap-3 sm:grid-cols-2"
              >
                {INTAKE_CATEGORY_GUIDES.map((guide, idx) => {
                  const selected = guide.id === selectedGuide.id;
                  return (
                    <button
                      key={guide.id}
                      ref={(el) => {
                        tabRefs.current[idx] = el;
                      }}
                      type="button"
                      role="tab"
                      tabIndex={selected ? 0 : -1}
                      aria-selected={selected}
                      onClick={() => setSelectedCategoryId(guide.id)}
                      onKeyDown={(e) => {
                        const next = getNextTabIndex(e.key, idx, INTAKE_CATEGORY_GUIDES.length);
                        if (next !== null) {
                          e.preventDefault();
                          setSelectedCategoryId(INTAKE_CATEGORY_GUIDES[next].id);
                          tabRefs.current[next]?.focus();
                        }
                      }}
                      className={`rounded-md border p-4 text-left transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B98256] ${
                        selected
                          ? 'border-[#142438] bg-[#142438] text-white'
                          : 'border-[#E6E2DA] bg-white text-[#142438] hover:border-[#B98256]'
                      }`}
                    >
                      <span
                        className={`block text-[12px] font-semibold uppercase tracking-[0.9px] ${
                          selected ? 'text-[#B98256]' : 'text-[#83542C]'
                        }`}
                      >
                        {guide.slaTarget}
                      </span>
                      <span className="mt-1 block text-[16px] font-semibold">{guide.title}</span>
                    </button>
                  );
                })}
              </div>

              {/* Selected Routing Card */}
              <div className="rounded-md border border-[#E6E2DA] bg-white p-6 md:p-8">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E6E2DA] pb-4">
                  <div>
                    <span className="text-[12px] font-semibold uppercase tracking-[1px] text-[#364B41]">
                      Assigned Operational Unit
                    </span>
                    <h3 className="mt-0.5 text-[24px] leading-[30px] font-medium text-[#142438]">
                      {selectedGuide.department}
                    </h3>
                  </div>
                  <span className="inline-flex items-center gap-1.5 rounded-md bg-[#DEF7E8] px-3 py-1 text-[12px] font-semibold uppercase tracking-[0.8px] text-[#364B41]">
                    <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                    {selectedGuide.slaTarget}
                  </span>
                </div>

                <p className="mt-4 text-[15px] leading-[24px] text-[#223146]">
                  <strong className="font-semibold text-[#142438]">Common examples:</strong>{' '}
                  {selectedGuide.examples}
                </p>

                {openCountForCategory > 0 && (
                  <div className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded-md border border-[#E6E2DA] bg-[#F4F0E8]/70 px-3.5 py-2.5 text-[13px] text-[#223146]">
                    <span>
                      <strong className="font-semibold tabular-nums text-[#142438]">
                        {openCountForCategory}
                      </strong>{' '}
                      open {openCountForCategory === 1 ? 'report' : 'reports'} currently active in{' '}
                      {selectedGuide.title}.
                    </span>
                    <Link
                      href={`/services/track-concerns?unit=${encodeURIComponent(selectedGuide.title)}`}
                      className="font-medium text-[#83542C] underline underline-offset-4 hover:text-[#142438]"
                    >
                      Inspect before reporting
                    </Link>
                  </div>
                )}

                <div className="mt-6 flex flex-wrap items-center gap-4">
                  <Link
                    href={`/student/report-issue?category=${encodeURIComponent(selectedGuide.id)}`}
                    className="pressable icon-nudge inline-flex items-center gap-2 rounded-md bg-[#B98256] px-6 py-3 text-[14px] font-medium text-[#142438] transition-colors hover:bg-[#83542C] hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#142438]"
                  >
                    <span>Continue to Official Issue Form</span>
                    <ArrowRight className="h-4 w-4 transition-transform" aria-hidden="true" />
                  </Link>
                  <span className="text-[13px] text-[#667085]">
                    Requires AMU student sign-in to attach ticket tracking to your profile.
                  </span>
                </div>
              </div>
            </div>

            {/* Active Advisories Panel (5 cols) */}
            <aside className="rounded-md border border-[#E6E2DA] bg-white p-6 lg:col-span-5">
              <div className="mb-4 flex items-center justify-between gap-2 border-b border-[#E6E2DA] pb-3">
                <div className="flex items-center gap-2">
                  <AlertTriangle className="h-4 w-4 text-[#83542C]" aria-hidden="true" />
                  <h3 className="text-[16px] font-semibold text-[#142438]">
                    Active Maintenance Advisories
                  </h3>
                </div>
                <span className="rounded-md bg-[#F4F0E8] px-2 py-0.5 text-[12px] font-semibold uppercase tracking-[0.6px] text-[#364B41]">
                  {hasLiveFeed ? 'Live feed' : 'Campus notice'}
                </span>
              </div>

              <div className="divide-y divide-[#E6E2DA]">
                {advisories.slice(0, 3).map((adv) => (
                  <div key={adv.id} className="py-4 first:pt-1 last:pb-1">
                    <div className="flex items-center gap-2 text-[12px] font-semibold uppercase tracking-[0.8px] text-[#83542C]">
                      <span>{adv.departmentName || 'Campus Operations'}</span>
                      {adv.pinBanner && (
                        <span className="rounded-md bg-[#FFEDE3] px-1.5 py-0.5 text-[#83542C]">
                          Pinned
                        </span>
                      )}
                    </div>
                    <p className="mt-1 text-[15px] font-semibold text-[#142438]">{adv.title}</p>
                    <p className="mt-1 text-[13px] leading-[20px] text-[#667085]">{adv.message}</p>
                  </div>
                ))}
              </div>
            </aside>
          </div>
        </div>
      </section>

      {/* SECTION C — HOW CAMPUS CARE WORKS (PURE WHITE) */}
      <section className="bg-white py-16 text-[#142438] md:py-24">
        <div className="mx-auto max-w-7xl px-6 md:px-12">
          <div className="mb-12 max-w-2xl">
            <span className="text-[12px] font-semibold uppercase tracking-[1.2px] text-[#364B41]">
              Three-Step Resolution Protocol
            </span>
            <h2 className="mt-1.5 text-[28px] leading-[34px] font-medium tracking-[-0.015em] text-[#142438] md:text-[40px] md:leading-[46px]">
              {triageBlock.subheadline}
            </h2>
          </div>

          <div className="grid grid-cols-1 gap-8 md:grid-cols-3">
            {dispatchSteps.map((item) => (
              <div
                key={item.step}
                className="flex flex-col gap-3 border-t-2 border-[#B98256] pt-5"
              >
                <span className="text-[32px] font-medium text-[#83542C]">
                  {item.step}
                </span>
                <h3 className="text-[19px] font-semibold text-[#142438]">{item.title}</h3>
                <p className="text-[15px] leading-[24px] text-[#667085]">{item.description}</p>
              </div>
            ))}
          </div>

          <div className="mt-12 flex flex-wrap items-center justify-between gap-4 rounded-md border border-[#E6E2DA] bg-[#F4F0E8] p-6">
            <div className="flex items-start gap-3">
              <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-[#364B41]" aria-hidden="true" />
              <div>
                <p className="text-[15px] font-semibold text-[#142438]">
                  {triageBlock.meta?.calloutTitle}
                </p>
                <p className="text-[14px] text-[#223146]">
                  {triageBlock.meta?.calloutDescription}
                </p>
              </div>
            </div>
            <Link
              href="/student/report-issue"
              className="pressable inline-flex items-center gap-2 rounded-md bg-[#142438] px-5 py-3 text-[14px] font-medium text-white transition-colors hover:bg-[#B98256] hover:text-[#142438]"
            >
              <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
              <span>Report Now</span>
            </Link>
          </div>
        </div>
      </section>
    </>
  );
}
