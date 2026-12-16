'use client';

import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { CalendarClock, Check, CheckCircle2, Users, X } from 'lucide-react';
import {
  CLUB_DIRECTORY_CATEGORIES,
  type StudentOrgProfile,
} from '@/features/landing/clubs-data';
import { EASE_OUT } from '@/features/landing/union-data';

interface OrganizationProfileModalProps {
  org: StudentOrgProfile | null;
  onClose: () => void;
}

export function OrganizationProfileModal({ org, onClose }: OrganizationProfileModalProps) {
  const reduceMotion = useReducedMotion();
  const [requestedIds, setRequestedIds] = useState<string[]>([]);
  const [studentIdCode, setStudentIdCode] = useState('');
  const [interestNote, setInterestNote] = useState('');
  const closeBtnRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!org) return;
    setStudentIdCode('');
    setInterestNote('');
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const focusTimer = window.setTimeout(() => closeBtnRef.current?.focus(), 20);
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onKeyDown);
    return () => {
      window.clearTimeout(focusTimer);
      document.body.style.overflow = prevOverflow;
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [org, onClose]);

  const isRequested = org ? requestedIds.includes(org.id) : false;

  const handleJoin = () => {
    if (!org) return;
    setRequestedIds((prev) => (prev.includes(org.id) ? prev : [...prev, org.id]));
  };

  return (
    <AnimatePresence>
      {org && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="org-modal-title"
        >
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2, ease: EASE_OUT }}
            onClick={onClose}
            className="fixed inset-0 bg-[#0B1C30]/80 backdrop-blur-xs"
          />

          <motion.div
            initial={reduceMotion ? { opacity: 0 } : { opacity: 0, transform: 'scale(0.96)' }}
            animate={{ opacity: 1, transform: 'scale(1)' }}
            exit={reduceMotion ? { opacity: 0 } : { opacity: 0, transform: 'scale(0.96)' }}
            transition={{ duration: 0.22, ease: EASE_OUT }}
            style={{ transformOrigin: 'center' }}
            className="relative z-10 max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-[2px] border border-[#E6E2DA] bg-white text-[#142438] shadow-xl"
          >
            <div className="relative">
              <img
                src={org.cover}
                alt={`${org.name} cover`}
                className="h-52 w-full object-cover sm:h-56"
              />
              <button
                ref={closeBtnRef}
                type="button"
                aria-label="Close organization profile"
                onClick={onClose}
                className="absolute top-4 right-4 inline-flex h-10 w-10 items-center justify-center rounded-[2px] bg-[#142438] text-white transition-colors hover:bg-[#B98256] hover:text-[#142438] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B98256]"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>

            <div className="flex flex-col gap-5 p-6 sm:p-8">
              <div className="flex items-start justify-between gap-4 border-b border-[#E6E2DA] pb-4">
                <div>
                  <span className="text-[12px] leading-4 font-semibold uppercase tracking-[1.2px] text-[#83542C]">
                    {org.category} · {org.deptLabel}
                  </span>
                  <h3
                    id="org-modal-title"
                    className="font-display mt-1 text-[24px] leading-[30px] font-medium text-[#142438] md:text-[32px] md:leading-[38px]"
                  >
                    {org.name}
                  </h3>
                  <div className="mt-2.5 flex flex-wrap items-center gap-3 text-[13px] tabular-nums text-[#223146]">
                    <span
                      className={`inline-flex items-center gap-1.5 rounded-[2px] px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-[0.8px] ${
                        org.status === 'selective'
                          ? 'bg-[#FFEDE3] text-[#83542C]'
                          : 'bg-[#DEF7E8] text-[#364B41]'
                      }`}
                    >
                      <span
                        aria-hidden="true"
                        className={`h-1.5 w-1.5 rounded-full ${
                          org.status === 'selective' ? 'bg-[#83542C]' : 'bg-[#364B41]'
                        }`}
                      />
                      {org.statusLabel}
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <Users className="h-3.5 w-3.5 text-[#83542C]" aria-hidden="true" />
                      {org.memberLabel}
                    </span>
                    {org.meetingSchedule && (
                      <span className="inline-flex items-center gap-1.5 text-[#667085]">
                        <CalendarClock className="h-3.5 w-3.5 text-[#83542C]" aria-hidden="true" />
                        {org.meetingSchedule}
                      </span>
                    )}
                  </div>
                </div>
                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-[2px] bg-[#142438] font-display text-[20px] font-medium text-[#B98256]">
                  {org.logo}
                </div>
              </div>

              <div>
                <h4 className="mb-1 text-[12px] leading-4 font-semibold uppercase tracking-[0.8px] text-[#364B41]">
                  About &amp; Mission
                </h4>
                <p className="text-[15.5px] leading-[25px] text-[#667085]">{org.about}</p>
              </div>

              <div className="grid grid-cols-1 gap-4 rounded-[2px] bg-[#F4F0E8] p-4 sm:grid-cols-2">
                <div className="flex items-start gap-3.5">
                  {org.presidentPhotoUrl ? (
                    <img
                      src={org.presidentPhotoUrl}
                      alt={`${org.presidentName || org.name} — Club President`}
                      className="h-16 w-14 shrink-0 rounded-[2px] border border-[#E6E2DA] object-cover"
                    />
                  ) : (
                    <div
                      aria-hidden="true"
                      className="flex h-16 w-14 shrink-0 items-center justify-center rounded-[2px] bg-[#142438] font-display text-[18px] font-medium text-[#B98256]"
                    >
                      {(org.presidentName || org.contact.split('·')[0] || org.logo)
                        .trim()
                        .split(' ')
                        .filter(Boolean)
                        .slice(0, 2)
                        .map((w) => w[0]?.toUpperCase() ?? '')
                        .join('')}
                    </div>
                  )}
                  <div className="min-w-0">
                    <h4 className="text-[12px] leading-4 font-semibold uppercase tracking-[1.2px] text-[#83542C]">
                      Club President &amp; Contact
                    </h4>
                    {org.presidentName && (
                      <p className="mt-1 font-display text-[16px] leading-5 font-medium text-[#142438]">
                        {org.presidentName}
                      </p>
                    )}
                    <p className="mt-1 text-[13.5px] leading-[20px] text-[#223146]">{org.contact}</p>
                  </div>
                </div>
                <div>
                  <h4 className="text-[12px] leading-4 font-semibold uppercase tracking-[1.2px] text-[#83542C]">
                    Activities &amp; Requirements
                  </h4>
                  <p className="mt-1 text-[14px] leading-[22px] text-[#223146]">
                    {org.requirements}
                  </p>
                </div>
              </div>

              {!isRequested && (
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div>
                    <label
                      htmlFor="join-student-id"
                      className="mb-1 block text-[11px] font-semibold uppercase tracking-[0.8px] text-[#223146]"
                    >
                      Student ID (Optional)
                    </label>
                    <input
                      id="join-student-id"
                      type="text"
                      value={studentIdCode}
                      onChange={(e) => setStudentIdCode(e.target.value)}
                      placeholder="e.g., NSR/1420/16"
                      className="w-full rounded-[2px] border border-[#E6E2DA] px-3 py-2 text-[13.5px] text-[#142438] placeholder:text-[#667085] focus:border-[#B98256] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="join-interest-note"
                      className="mb-1 block text-[11px] font-semibold uppercase tracking-[0.8px] text-[#223146]"
                    >
                      Interest Note (Optional)
                    </label>
                    <input
                      id="join-interest-note"
                      type="text"
                      value={interestNote}
                      onChange={(e) => setInterestNote(e.target.value)}
                      placeholder="Skills or sessions you want to join"
                      className="w-full rounded-[2px] border border-[#E6E2DA] px-3 py-2 text-[13.5px] text-[#142438] placeholder:text-[#667085] focus:border-[#B98256] focus:outline-none"
                    />
                  </div>
                </div>
              )}

              <div className="flex flex-wrap items-center justify-between gap-4 border-t border-[#E6E2DA] pt-4">
                <span role="status" className="text-[14px] text-[#364B41]">
                  {isRequested ? 'Membership request recorded for coordinator review.' : ''}
                </span>
                <button
                  type="button"
                  onClick={handleJoin}
                  className={`pressable inline-flex items-center gap-2 rounded-[2px] px-8 py-3.5 text-[14px] font-medium tracking-[0.2px] transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B98256] ${
                    isRequested
                      ? 'bg-[#364B41] text-[#DEF7E8]'
                      : 'bg-[#B98256] text-[#142438] hover:bg-[#83542C] hover:text-white'
                  }`}
                >
                  {isRequested ? (
                    <>
                      <Check className="h-4 w-4" aria-hidden="true" />
                      <span>Request Sent</span>
                    </>
                  ) : (
                    <span>Join Organization</span>
                  )}
                </button>
              </div>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}

interface RegisterClubModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export function RegisterClubModal({ isOpen, onClose }: RegisterClubModalProps) {
  const reduceMotion = useReducedMotion();
  const [orgName, setOrgName] = useState('');
  const [category, setCategory] = useState('Academic Clubs');
  const [proposerName, setProposerName] = useState('');
  const [proposerEmail, setProposerEmail] = useState('');
  const [studentIdCode, setStudentIdCode] = useState('');
  const [mission, setMission] = useState('');
  const [submittedName, setSubmittedName] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!isOpen) return;
    setOrgName('');
    setCategory('Academic Clubs');
    setProposerName('');
    setProposerEmail('');
    setStudentIdCode('');
    setMission('');
    setSubmittedName(null);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const focusTimer = window.setTimeout(() => inputRef.current?.focus(), 20);
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onKeyDown);
    return () => {
      window.clearTimeout(focusTimer);
      document.body.style.overflow = prevOverflow;
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [isOpen, onClose]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!orgName.trim() || !mission.trim()) return;

    const trimmedName = orgName.trim();
    setSubmittedName(trimmedName);

    if (typeof fetch === 'function') {
      void fetch('/api/public/union-intake', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          kind: 'club-proposal',
          clubName: trimmedName,
          category,
          proposerName: proposerName.trim() || 'Student Proposer',
          proposerEmail: proposerEmail.trim() || 'student@amu.edu.et',
          studentIdCode: studentIdCode.trim() || 'AMU/PROPOSAL',
          missionSummary: mission.trim(),
        }),
      }).catch(() => {});
    }
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="register-club-title"
        >
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2, ease: EASE_OUT }}
            onClick={onClose}
            className="fixed inset-0 bg-[#0B1C30]/80 backdrop-blur-xs"
          />

          <motion.div
            initial={reduceMotion ? { opacity: 0 } : { opacity: 0, transform: 'scale(0.96)' }}
            animate={{ opacity: 1, transform: 'scale(1)' }}
            exit={reduceMotion ? { opacity: 0 } : { opacity: 0, transform: 'scale(0.96)' }}
            transition={{ duration: 0.22, ease: EASE_OUT }}
            style={{ transformOrigin: 'center' }}
            className="relative z-10 max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-[2px] border border-[#E6E2DA] bg-white p-6 text-[#142438] shadow-xl sm:p-8"
          >
            <div className="mb-6 flex items-center justify-between border-b border-[#E6E2DA] pb-4">
              <h3
                id="register-club-title"
                className="font-display text-[24px] leading-[30px] font-medium text-[#142438]"
              >
                Register a Student Organization
              </h3>
              <button
                type="button"
                aria-label="Close registration form"
                onClick={onClose}
                className="p-1 text-[#142438] transition-colors hover:text-[#83542C] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B98256]"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>

            {submittedName ? (
              <div role="status" className="space-y-4">
                <div className="flex items-start gap-3 rounded-[2px] border border-[#364B41]/30 bg-[#DEF7E8] p-4 text-[#364B41]">
                  <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
                  <div>
                    <p className="text-[15px] font-semibold text-[#142438]">
                      Proposal received for Student Union review.
                    </p>
                    <p className="mt-1 text-[13.5px]">
                      &ldquo;{submittedName}&rdquo; ({category}) has been submitted to the Clubs
                      &amp; Societies Committee.
                    </p>
                  </div>
                </div>
                <div className="flex justify-end">
                  <button
                    type="button"
                    onClick={onClose}
                    className="pressable rounded-[2px] bg-[#142438] px-6 py-2.5 text-[14px] font-medium text-white hover:bg-[#B98256] hover:text-[#142438] cursor-pointer"
                  >
                    Close
                  </button>
                </div>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="flex flex-col gap-4">
                <div>
                  <label
                    htmlFor="reg-name"
                    className="mb-1 block text-[12px] leading-4 font-semibold uppercase tracking-[0.8px] text-[#142438]"
                  >
                    Proposed Organization Name
                  </label>
                  <input
                    ref={inputRef}
                    id="reg-name"
                    type="text"
                    required
                    value={orgName}
                    onChange={(e) => setOrgName(e.target.value)}
                    placeholder="e.g., AMU Renewable Energy Society"
                    className="w-full rounded-[2px] border border-[#E6E2DA] px-4 py-2.5 text-[14px] text-[#142438] placeholder:text-[#667085] focus:border-[#B98256] focus:outline-none"
                  />
                </div>

                <div>
                  <label
                    htmlFor="reg-cat"
                    className="mb-1 block text-[12px] leading-4 font-semibold uppercase tracking-[0.8px] text-[#142438]"
                  >
                    Category
                  </label>
                  <select
                    id="reg-cat"
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    className="w-full rounded-[2px] border border-[#E6E2DA] px-4 py-2.5 text-[14px] text-[#142438] focus:border-[#B98256] focus:outline-none"
                  >
                    {CLUB_DIRECTORY_CATEGORIES.filter((c) => c.value !== 'all').map((cat) => (
                      <option key={cat.value} value={cat.value}>
                        {cat.value}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div>
                    <label
                      htmlFor="reg-proposer"
                      className="mb-1 block text-[12px] leading-4 font-semibold uppercase tracking-[0.8px] text-[#142438]"
                    >
                      Coordinator Name
                    </label>
                    <input
                      id="reg-proposer"
                      type="text"
                      value={proposerName}
                      onChange={(e) => setProposerName(e.target.value)}
                      placeholder="Full name"
                      className="w-full rounded-[2px] border border-[#E6E2DA] px-3.5 py-2 text-[14px] text-[#142438] placeholder:text-[#667085] focus:border-[#B98256] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="reg-student-id"
                      className="mb-1 block text-[12px] leading-4 font-semibold uppercase tracking-[0.8px] text-[#142438]"
                    >
                      Student ID
                    </label>
                    <input
                      id="reg-student-id"
                      type="text"
                      value={studentIdCode}
                      onChange={(e) => setStudentIdCode(e.target.value)}
                      placeholder="e.g., NSR/0412/16"
                      className="w-full rounded-[2px] border border-[#E6E2DA] px-3.5 py-2 text-[14px] text-[#142438] placeholder:text-[#667085] focus:border-[#B98256] focus:outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="reg-email"
                    className="mb-1 block text-[12px] leading-4 font-semibold uppercase tracking-[0.8px] text-[#142438]"
                  >
                    AMU Email
                  </label>
                  <input
                    id="reg-email"
                    type="email"
                    value={proposerEmail}
                    onChange={(e) => setProposerEmail(e.target.value)}
                    placeholder="student@amu.edu.et"
                    className="w-full rounded-[2px] border border-[#E6E2DA] px-4 py-2 text-[14px] text-[#142438] placeholder:text-[#667085] focus:border-[#B98256] focus:outline-none"
                  />
                </div>

                <div>
                  <label
                    htmlFor="reg-desc"
                    className="mb-1 block text-[12px] leading-4 font-semibold uppercase tracking-[0.8px] text-[#142438]"
                  >
                    Mission &amp; Planned Activities
                  </label>
                  <textarea
                    id="reg-desc"
                    rows={3}
                    required
                    value={mission}
                    onChange={(e) => setMission(e.target.value)}
                    placeholder="Briefly describe your objectives and founding student members..."
                    className="w-full rounded-[2px] border border-[#E6E2DA] px-4 py-2.5 text-[14px] text-[#142438] placeholder:text-[#667085] focus:border-[#B98256] focus:outline-none"
                  />
                </div>

                <div className="flex items-center justify-end gap-3 pt-2">
                  <button
                    type="button"
                    onClick={onClose}
                    className="rounded-[2px] border border-[#E6E2DA] px-4 py-2 text-[14px] font-medium text-[#142438] hover:bg-[#F4F0E8] cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="pressable rounded-[2px] bg-[#142438] px-6 py-2.5 text-[14px] font-medium text-white transition-colors hover:bg-[#B98256] hover:text-[#142438] cursor-pointer"
                  >
                    Submit Proposal
                  </button>
                </div>
              </form>
            )}
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
