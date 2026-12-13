'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import { motion, useReducedMotion } from 'framer-motion';
import {
  ArrowUp,
  BarChart3,
  CheckCircle2,
  MessageSquarePlus,
  Vote,
} from 'lucide-react';
import {
  STUDENT_PROPOSALS,
  UNION_POLL_OPTIONS,
  UNION_POLL_QUESTION,
  fadeUp,
} from '@/features/landing/union-data';

export function StudentVoiceSection() {
  const reduceMotion = useReducedMotion();
  const [supportedProposalIds, setSupportedProposalIds] = useState<string[]>([]);
  const [selectedPollOptionId, setSelectedPollOptionId] = useState<string | null>(null);

  const toggleProposalSupport = (id: string) => {
    setSupportedProposalIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const totalPollVotes = useMemo(() => {
    const baseTotal = UNION_POLL_OPTIONS.reduce((sum, opt) => sum + opt.votes, 0);
    return baseTotal + (selectedPollOptionId ? 1 : 0);
  }, [selectedPollOptionId]);

  return (
    <motion.section
      id="student-voice"
      initial={reduceMotion ? false : 'hidden'}
      whileInView="visible"
      viewport={{ once: true, amount: 0.15 }}
      variants={fadeUp}
      aria-labelledby="student-voice-heading"
      className="my-6 w-full rounded-2xl border border-[#D7E7DE] bg-white p-6 shadow-card sm:p-8"
    >
      <div className="mb-8 flex flex-col items-start justify-between gap-3 md:flex-row md:items-end">
        <div>
          <span className="text-[11px] font-semibold uppercase tracking-widest text-[#0F6B5B]">
            STUDENT VOICE &amp; ADVOCACY
          </span>
          <h2
            id="student-voice-heading"
            className="mt-1 text-[28px] leading-9 font-semibold tracking-[-0.025em] text-[#051F20]"
          >
            Shape campus decisions, not just maintenance tickets.
          </h2>
          <p className="mt-1 text-[14px] text-[#3E5C50]">
            Back student-authored proposals, track what reached the Senate floor, and vote in this
            week&apos;s Student Union pulse poll.
          </p>
        </div>

        <Link
          href="/register"
          className="pressable inline-flex h-10 shrink-0 items-center justify-center gap-2 rounded-lg bg-[#0F6B5B] px-4 text-[12.5px] font-semibold text-white shadow-xs hover:bg-[#0F3D36] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F6B5B] focus-visible:ring-offset-2"
        >
          <MessageSquarePlus className="h-4 w-4" aria-hidden="true" />
          <span>Pitch a Proposal</span>
        </Link>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Left 7 cols: Active Proposals & Petitions */}
        <div className="space-y-4 lg:col-span-7">
          <div className="flex items-center justify-between">
            <span className="text-[11.5px] font-semibold uppercase tracking-wider text-[#235347]">
              Active Student Petitions &amp; Proposals
            </span>
            <span className="text-[11.5px] text-[#3E5C50]">
              Click to add your signature preview
            </span>
          </div>

          {STUDENT_PROPOSALS.map((proposal) => {
            const isSupported = supportedProposalIds.includes(proposal.id);
            const currentSupporters = proposal.supporters + (isSupported ? 1 : 0);
            const pct = Math.min(100, Math.round((currentSupporters / proposal.goal) * 100));

            const statusBadge =
              proposal.status === 'Approved'
                ? 'bg-[#BFEFD9] text-[#0B2B26]'
                : proposal.status === 'In Committee'
                  ? 'bg-[#CFF5EA] text-[#0F3D36]'
                  : 'bg-[#EAF4EE] text-[#235347]';

            return (
              <div
                key={proposal.id}
                className="card-lift rounded-xl border border-[#D7E7DE] bg-[#F5F9F7] p-4 hover:border-[#8EB69B] hover:bg-white"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className={`rounded px-2 py-0.5 text-[10.5px] font-semibold ${statusBadge}`}>
                      {proposal.status}
                    </span>
                    <span className="text-[11px] font-medium text-[#3E5C50]">
                      {proposal.category} · by {proposal.submittedBy}
                    </span>
                  </div>
                  <span className="text-[11.5px] font-semibold text-[#0F6B5B]">
                    {currentSupporters} / {proposal.goal} signatures
                  </span>
                </div>

                <h3 className="mt-2 text-[16px] font-semibold text-[#051F20]">
                  {proposal.title}
                </h3>
                <p className="mt-1 text-[13px] leading-relaxed text-[#3E5C50]">
                  {proposal.summary}
                </p>

                <div className="mt-3 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                  <div className="flex-1">
                    <div className="h-2 w-full overflow-hidden rounded-full bg-[#D7E7DE]">
                      <div
                        className="h-full origin-left rounded-full bg-[#0F6B5B] transition-transform duration-300 ease-[var(--ease-out)]"
                        style={{ transform: `scaleX(${pct / 100})` }}
                      />
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => toggleProposalSupport(proposal.id)}
                    aria-pressed={isSupported}
                    className={`pressable inline-flex h-8 shrink-0 items-center justify-center gap-1.5 rounded-lg px-3 text-[12px] font-semibold cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F6B5B] focus-visible:ring-offset-1 ${
                      isSupported
                        ? 'bg-[#0F6B5B] text-white'
                        : 'border border-[#D7E7DE] bg-white text-[#051F20] hover:bg-[#EAF4EE]'
                    }`}
                  >
                    <ArrowUp
                      className={`h-3.5 w-3.5 transition-transform duration-150 ${
                        isSupported ? '-translate-y-0.5' : ''
                      }`}
                      aria-hidden="true"
                    />
                    <span>{isSupported ? 'Supported' : 'Support Idea'}</span>
                  </button>
                </div>
              </div>
            );
          })}
        </div>

        {/* Right 5 cols: Interactive Quick Poll */}
        <div className="flex flex-col justify-between rounded-xl border border-[#8EB69B]/60 bg-[#EDF5F0] p-5 lg:col-span-5">
          <div>
            <div className="mb-3 flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-[#0F6B5B]">
                <Vote className="h-4 w-4" aria-hidden="true" />
                Quick Union Poll
              </span>
              <span className="inline-flex items-center gap-1 rounded-full bg-white px-2.5 py-0.5 text-[11px] font-semibold text-[#235347]">
                <BarChart3 className="h-3 w-3 text-[#0F6B5B]" aria-hidden="true" />
                {totalPollVotes} votes
              </span>
            </div>

            <h3 className="text-[18px] leading-snug font-semibold text-[#051F20]">
              {UNION_POLL_QUESTION}
            </h3>
            <p className="mt-1 text-[12.5px] text-[#3E5C50]">
              Select one option to cast your vote and preview real-time student consensus.
            </p>

            <div
              className="mt-5 space-y-2.5"
              role="radiogroup"
              aria-label="Student Union agenda poll"
            >
              {UNION_POLL_OPTIONS.map((option) => {
                const isSelected = selectedPollOptionId === option.id;
                const optionVotes = option.votes + (isSelected ? 1 : 0);
                const pct = Math.round((optionVotes / totalPollVotes) * 100);

                return (
                  <button
                    key={option.id}
                    type="button"
                    role="radio"
                    aria-checked={isSelected}
                    onClick={() => setSelectedPollOptionId(option.id)}
                    className={`pressable relative w-full overflow-hidden rounded-xl border p-3.5 text-left cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F6B5B] focus-visible:ring-offset-1 ${
                      isSelected
                        ? 'border-[#0F6B5B] bg-white shadow-xs ring-2 ring-[#0F6B5B]/20'
                        : 'border-[#D7E7DE] bg-white hover:border-[#8EB69B]'
                    }`}
                  >
                    <div
                      className="pointer-events-none absolute inset-0 origin-left bg-[#DAF1DE]/65 transition-transform duration-300 ease-[var(--ease-out)]"
                      style={{ transform: `scaleX(${selectedPollOptionId ? pct / 100 : 0})` }}
                    />
                    <div className="relative z-10 flex items-center justify-between gap-2">
                      <span className="flex items-center gap-2 text-[13px] font-medium text-[#051F20]">
                        {isSelected && (
                          <CheckCircle2
                            className="h-4 w-4 shrink-0 text-[#0F6B5B]"
                            aria-hidden="true"
                          />
                        )}
                        <span>{option.label}</span>
                      </span>
                      <span className="shrink-0 text-[12px] font-semibold text-[#0F6B5B]">
                        {selectedPollOptionId ? `${pct}%` : `${option.votes}`}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="mt-5 flex items-center justify-between border-t border-[#D7E7DE] pt-3 text-[12px] text-[#3E5C50]">
            <span>
              {selectedPollOptionId
                ? 'Thanks! Your poll choice is recorded in this preview.'
                : 'Sign in with your student email for official Senate ballots.'}
            </span>
            <Link
              href="/login"
              className="shrink-0 font-semibold text-[#0F6B5B] hover:underline"
            >
              Student Ballot →
            </Link>
          </div>
        </div>
      </div>
    </motion.section>
  );
}
