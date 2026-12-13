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
      viewport={{ once: true, amount: 0.12 }}
      variants={fadeUp}
      aria-labelledby="student-voice-heading"
      className="px-4 py-14 sm:px-8 sm:py-18"
    >
      <div className="mb-10 flex flex-col items-start justify-between gap-4 md:flex-row md:items-end">
        <div className="max-w-2xl">
          <span className="font-mono text-[11px] font-medium uppercase tracking-[0.14em] text-[#0F6B5B]">
            STUDENT VOICE &amp; ADVOCACY
          </span>
          <h2
            id="student-voice-heading"
            className="mt-2 text-[28px] leading-[1.15] font-semibold tracking-[-0.03em] text-[#0A0F0E] sm:text-[34px]"
          >
            Shape campus decisions, not just maintenance tickets.
          </h2>
          <p className="mt-2 text-[14.5px] leading-relaxed text-[#52605C]">
            Back student-authored proposals, track what reached the Senate floor, and vote in this
            week&apos;s Student Union pulse poll.
          </p>
        </div>

        <Link
          href="/register"
          className="pressable inline-flex h-10 shrink-0 items-center justify-center gap-2 rounded-full bg-[#0A0F0E] px-5 text-[12.5px] font-medium text-white hover:bg-[#0F6B5B] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F6B5B] focus-visible:ring-offset-2"
        >
          <MessageSquarePlus className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Pitch a Proposal</span>
        </Link>
      </div>

      <div className="grid grid-cols-1 overflow-hidden rounded-xl border border-[#E4E7E6] bg-white lg:grid-cols-12 lg:divide-x lg:divide-[#E4E7E6]">
        {/* Left 7 cols: Active Proposals & Petitions */}
        <div className="divide-y divide-[#E4E7E6] lg:col-span-7">
          <div className="flex items-center justify-between bg-[#FAFAFA] px-5 py-3 sm:px-6">
            <span className="font-mono text-[11px] font-medium uppercase tracking-[0.12em] text-[#52605C]">
              Active Student Petitions &amp; Proposals
            </span>
            <span className="text-[11.5px] text-[#667570]">
              Click to add your signature preview
            </span>
          </div>

          {STUDENT_PROPOSALS.map((proposal) => {
            const isSupported = supportedProposalIds.includes(proposal.id);
            const currentSupporters = proposal.supporters + (isSupported ? 1 : 0);
            const pct = Math.min(100, Math.round((currentSupporters / proposal.goal) * 100));

            const statusBadge =
              proposal.status === 'Approved'
                ? 'border-[#B8E3D5] bg-[#E8F7F2] text-[#0F6B5B]'
                : proposal.status === 'In Committee'
                  ? 'border-[#C6E5DC] bg-[#F1FAF7] text-[#0F6B5B]'
                  : 'border-[#E4E7E6] bg-[#FAFAFA] text-[#52605C]';

            return (
              <div
                key={proposal.id}
                className="p-5 transition-colors duration-150 hover:bg-[#FAFAFA]/70 sm:p-6"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span
                      className={`rounded-full border px-2.5 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-wider ${statusBadge}`}
                    >
                      {proposal.status}
                    </span>
                    <span className="text-[12px] text-[#667570]">
                      {proposal.category} · by {proposal.submittedBy}
                    </span>
                  </div>
                  <span className="font-mono text-[11.5px] font-medium tabular-nums text-[#0A0F0E]">
                    {currentSupporters}/{proposal.goal} signatures
                  </span>
                </div>

                <h3 className="mt-2.5 text-[16px] font-semibold tracking-tight text-[#0A0F0E]">
                  {proposal.title}
                </h3>
                <p className="mt-1 text-[13.5px] leading-relaxed text-[#52605C]">
                  {proposal.summary}
                </p>

                <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                  <div className="flex-1">
                    <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#ECEFEF]">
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
                    className={`pressable inline-flex h-8 shrink-0 items-center justify-center gap-1.5 rounded-full px-3.5 text-[12px] font-medium cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F6B5B] focus-visible:ring-offset-1 ${
                      isSupported
                        ? 'bg-[#0F6B5B] text-white'
                        : 'border border-[#E4E7E6] bg-white text-[#0A0F0E] hover:border-[#0A0F0E]'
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
        <div className="flex flex-col justify-between border-t border-[#E4E7E6] bg-[#FAFAFA] p-5 sm:p-6 lg:col-span-5 lg:border-t-0">
          <div>
            <div className="mb-4 flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5 font-mono text-[11px] font-medium uppercase tracking-[0.12em] text-[#0F6B5B]">
                <Vote className="h-3.5 w-3.5" aria-hidden="true" />
                Quick Union Poll
              </span>
              <span className="inline-flex items-center gap-1 rounded-full border border-[#E4E7E6] bg-white px-2.5 py-0.5 font-mono text-[11px] font-medium tabular-nums text-[#0A0F0E]">
                <BarChart3 className="h-3 w-3 text-[#0F6B5B]" aria-hidden="true" />
                {totalPollVotes} votes
              </span>
            </div>

            <h3 className="text-[18px] leading-snug font-semibold tracking-tight text-[#0A0F0E]">
              {UNION_POLL_QUESTION}
            </h3>
            <p className="mt-1.5 text-[13px] text-[#52605C]">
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
                    className={`pressable relative w-full overflow-hidden rounded-lg border p-3.5 text-left cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F6B5B] focus-visible:ring-offset-1 ${
                      isSelected
                        ? 'border-[#0F6B5B] bg-white ring-1 ring-[#0F6B5B]/25'
                        : 'border-[#E4E7E6] bg-white hover:border-[#B9C4C0]'
                    }`}
                  >
                    <div
                      className="pointer-events-none absolute inset-0 origin-left bg-[#0F6B5B]/10 transition-transform duration-300 ease-[var(--ease-out)]"
                      style={{ transform: `scaleX(${selectedPollOptionId ? pct / 100 : 0})` }}
                    />
                    <div className="relative z-10 flex items-center justify-between gap-2">
                      <span className="flex items-center gap-2 text-[13px] font-medium text-[#0A0F0E]">
                        {isSelected && (
                          <CheckCircle2
                            className="h-4 w-4 shrink-0 text-[#0F6B5B]"
                            aria-hidden="true"
                          />
                        )}
                        <span>{option.label}</span>
                      </span>
                      <span className="shrink-0 font-mono text-[12px] font-semibold tabular-nums text-[#0F6B5B]">
                        {selectedPollOptionId ? `${pct}%` : `${option.votes}`}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="mt-6 flex items-center justify-between border-t border-[#E4E7E6] pt-4 text-[12px] text-[#52605C]">
            <span>
              {selectedPollOptionId
                ? 'Thanks! Your poll choice is recorded in this preview.'
                : 'Sign in with your student email for official Senate ballots.'}
            </span>
            <Link
              href="/login"
              className="shrink-0 font-medium text-[#0F6B5B] hover:underline"
            >
              Student Ballot →
            </Link>
          </div>
        </div>
      </div>
    </motion.section>
  );
}
