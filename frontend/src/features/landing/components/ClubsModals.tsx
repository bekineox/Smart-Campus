'use client';

import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { CalendarClock, Check, CheckCircle2, Loader2, Users, X } from 'lucide-react';
import {
  CLUB_DIRECTORY_CATEGORIES,
  type StudentOrgProfile,
} from '@/features/landing/clubs-data';
import { EASE_OUT } from '@/features/landing/union-data';

interface OrganizationProfileModalProps {
  org: StudentOrgProfile | null;
  onClose: () => void;
}

const YEAR_LEVELS = [
  '1st Year',
  '2nd Year',
  '3rd Year',
  '4th Year',
  '5th Year',
  'Postgraduate',
] as const;

export function OrganizationProfileModal({ org, onClose }: OrganizationProfileModalProps) {
  const reduceMotion = useReducedMotion();
  const [requestedIds, setRequestedIds] = useState<string[]>([]);
  const [studentName, setStudentName] = useState('');
  const [studentIdCode, setStudentIdCode] = useState('');
  const [department, setDepartment] = useState('');
  const [yearLevel, setYearLevel] = useState<string>(YEAR_LEVELS[0]);
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [interestNote, setInterestNote] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const closeBtnRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!org) return;
    setStudentName('');
    setStudentIdCode('');
    setDepartment('');
    setYearLevel(YEAR_LEVELS[0]);
    setPhone('');
    setEmail('');
    setInterestNote('');
    setSubmitError(null);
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
  const isRegistrationOpen = org ? org.registrationOpen !== false : false;

  const handleJoinSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!org || !isRegistrationOpen) return;
    const cleanName = studentName.trim();
    const cleanId = studentIdCode.trim().toUpperCase();
    const cleanDept = department.trim();
    if (!cleanName || !cleanId || !cleanDept) {
      setSubmitError('Please fill in your full name, AMU Student ID, and department/campus.');
      return;
    }

    setSubmitError(null);
    setIsSubmitting(true);

    try {
      if (typeof fetch === 'function') {
        const res = await fetch('/api/public/union-intake', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            kind: 'club-registration',
            clubIdOrSlug: org.slug || org.id,
            clubName: org.name,
            studentName: cleanName,
            studentIdCode: cleanId,
            department: cleanDept,
            yearLevel,
            phone: phone.trim() || undefined,
            email: email.trim() || undefined,
            interestNote: interestNote.trim() || undefined,
          }),
        });
        if (!res.ok) {
          const errPayload = (await res.json().catch(() => ({}))) as { message?: string };
          throw new Error(errPayload.message || 'Unable to submit club registration');
        }
      }
      setRequestedIds((prev) => (prev.includes(org.id) ? prev : [...prev, org.id]));
    } catch (err) {
      setSubmitError(err instanceof Error ? err.message : 'Unable to submit club registration');
    } finally {
      setIsSubmitting(false);
    }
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
            className="relative z-10 max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-md border border-[#E6E2DA] bg-white text-[#142438] shadow-xl"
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
                className="absolute top-4 right-4 inline-flex h-10 w-10 items-center justify-center rounded-md bg-[#142438] text-white transition-colors hover:bg-[#B98256] hover:text-[#142438] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B98256]"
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
                    className="mt-1 text-[24px] leading-[30px] font-medium text-[#142438] md:text-[32px] md:leading-[38px]"
                  >
                    {org.name}
                  </h3>
                  <div className="mt-2.5 flex flex-wrap items-center gap-3 text-[13px] tabular-nums text-[#223146]">
                    <span
                      className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-[0.8px] ${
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
                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-md bg-[#142438] text-[20px] font-medium text-[#B98256]">
                  {org.logo}
                </div>
              </div>

              <div>
                <h4 className="mb-1 text-[12px] leading-4 font-semibold uppercase tracking-[0.8px] text-[#364B41]">
                  About &amp; Mission
                </h4>
                <p className="text-[15.5px] leading-[25px] text-[#667085]">{org.about}</p>
              </div>

              <div className="grid grid-cols-1 gap-4 rounded-md bg-[#F4F0E8] p-4 sm:grid-cols-2">
                <div>
                  <h4 className="text-[12px] leading-4 font-semibold uppercase tracking-[1.2px] text-[#83542C]">
                    Leadership &amp; Contact
                  </h4>
                  <p className="mt-1 text-[14px] leading-[22px] text-[#223146]">{org.contact}</p>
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

              {!isRegistrationOpen ? (
                <div
                  role="status"
                  className="rounded-md border border-[#E6E2DA] bg-[#F4F0E8] p-4 text-[14px] text-[#223146]"
                >
                  Registration for this club is currently closed. Reach out to {org.contact} for the
                  next onboarding intake.
                </div>
              ) : isRequested ? (
                <div
                  role="status"
                  className="flex items-start gap-3 rounded-md border border-[#364B41]/30 bg-[#DEF7E8] p-4 text-[#364B41]"
                >
                  <Check className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
                  <div>
                    <p className="text-[14px] font-semibold text-[#142438]">
                      Membership request recorded for coordinator review.
                    </p>
                    <p className="mt-0.5 text-[13px] text-[#364B41]">
                      Your details have been added to {org.name}&apos;s member roster in Union Studio.
                    </p>
                  </div>
                </div>
              ) : (
                <form
                  onSubmit={handleJoinSubmit}
                  className="space-y-3 rounded-md border border-[#E6E2DA] bg-[#F4F0E8]/60 p-4"
                >
                  <div className="flex items-center justify-between border-b border-[#E6E2DA] pb-2">
                    <h4 className="text-[12px] font-semibold uppercase tracking-[1px] text-[#83542C]">
                      Student Registration Form
                    </h4>
                    <span className="text-[11px] font-medium text-[#364B41]">Open Intake</span>
                  </div>

                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <div>
                      <label
                        htmlFor="join-student-name"
                        className="mb-1 block text-[11px] font-semibold uppercase tracking-[0.8px] text-[#223146]"
                      >
                        Full Name *
                      </label>
                      <input
                        id="join-student-name"
                        type="text"
                        required
                        value={studentName}
                        onChange={(e) => setStudentName(e.target.value)}
                        placeholder="e.g., Abebe Kebede"
                        className="w-full rounded-md border border-[#E6E2DA] bg-white px-3 py-2 text-[13.5px] text-[#142438] placeholder:text-[#667085] focus:border-[#B98256] focus:outline-none"
                      />
                    </div>

                    <div>
                      <label
                        htmlFor="join-student-id"
                        className="mb-1 block text-[11px] font-semibold uppercase tracking-[0.8px] text-[#223146]"
                      >
                        AMU Student ID *
                      </label>
                      <input
                        id="join-student-id"
                        type="text"
                        required
                        value={studentIdCode}
                        onChange={(e) => setStudentIdCode(e.target.value)}
                        placeholder="e.g., NSR/1420/16"
                        className="w-full rounded-md border border-[#E6E2DA] bg-white px-3 py-2 text-[13.5px] text-[#142438] placeholder:text-[#667085] focus:border-[#B98256] focus:outline-none"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <div>
                      <label
                        htmlFor="join-department"
                        className="mb-1 block text-[11px] font-semibold uppercase tracking-[0.8px] text-[#223146]"
                      >
                        Department / Campus *
                      </label>
                      <input
                        id="join-department"
                        type="text"
                        required
                        value={department}
                        onChange={(e) => setDepartment(e.target.value)}
                        placeholder="e.g., Software Eng · Main Campus"
                        className="w-full rounded-md border border-[#E6E2DA] bg-white px-3 py-2 text-[13.5px] text-[#142438] placeholder:text-[#667085] focus:border-[#B98256] focus:outline-none"
                      />
                    </div>

                    <div>
                      <label
                        htmlFor="join-year-level"
                        className="mb-1 block text-[11px] font-semibold uppercase tracking-[0.8px] text-[#223146]"
                      >
                        Year Level
                      </label>
                      <select
                        id="join-year-level"
                        value={yearLevel}
                        onChange={(e) => setYearLevel(e.target.value)}
                        className="w-full rounded-md border border-[#E6E2DA] bg-white px-3 py-2 text-[13.5px] text-[#142438] focus:border-[#B98256] focus:outline-none"
                      >
                        {YEAR_LEVELS.map((y) => (
                          <option key={y} value={y}>
                            {y}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <div>
                      <label
                        htmlFor="join-phone"
                        className="mb-1 block text-[11px] font-semibold uppercase tracking-[0.8px] text-[#223146]"
                      >
                        Phone Number (Optional)
                      </label>
                      <input
                        id="join-phone"
                        type="tel"
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                        placeholder="+251 9..."
                        className="w-full rounded-md border border-[#E6E2DA] bg-white px-3 py-2 text-[13.5px] text-[#142438] placeholder:text-[#667085] focus:border-[#B98256] focus:outline-none"
                      />
                    </div>
                    <div>
                      <label
                        htmlFor="join-email"
                        className="mb-1 block text-[11px] font-semibold uppercase tracking-[0.8px] text-[#223146]"
                      >
                        AMU Email (Optional)
                      </label>
                      <input
                        id="join-email"
                        type="email"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="student@amu.edu.et"
                        className="w-full rounded-md border border-[#E6E2DA] bg-white px-3 py-2 text-[13.5px] text-[#142438] placeholder:text-[#667085] focus:border-[#B98256] focus:outline-none"
                      />
                    </div>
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
                      className="w-full rounded-md border border-[#E6E2DA] bg-white px-3 py-2 text-[13.5px] text-[#142438] placeholder:text-[#667085] focus:border-[#B98256] focus:outline-none"
                    />
                  </div>

                  {submitError && (
                    <p role="alert" className="text-[13px] font-medium text-[#BA1A1A]">
                      {submitError}
                    </p>
                  )}

                  <div className="flex justify-end pt-2">
                    <button
                      type="submit"
                      disabled={isSubmitting}
                      className="pressable inline-flex items-center gap-2 rounded-md bg-[#B98256] px-7 py-3 text-[14px] font-medium tracking-[0.2px] text-[#142438] transition-colors hover:bg-[#83542C] hover:text-white cursor-pointer disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B98256]"
                    >
                      {isSubmitting ? (
                        <>
                          <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                          <span>Submitting...</span>
                        </>
                      ) : (
                        <span>Join Organization</span>
                      )}
                    </button>
                  </div>
                </form>
              )}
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
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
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
    setIsSubmitting(false);
    setSubmitError(null);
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

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;

    const trimmedName = orgName.trim();
    const cleanProposer = proposerName.trim();
    const cleanEmail = proposerEmail.trim().toLowerCase();
    const cleanStudentId = studentIdCode.trim().toUpperCase();
    const cleanMission = mission.trim();

    if (trimmedName.length < 3) {
      setSubmitError('Organization name must be at least 3 characters.');
      return;
    }
    if (cleanProposer.length < 2 || cleanStudentId.length < 3 || !cleanEmail) {
      setSubmitError('Please fill in coordinator name, AMU Student ID, and AMU email.');
      return;
    }
    if (cleanMission.length < 10) {
      setSubmitError('Please summarize your mission in at least 10 characters.');
      return;
    }

    setSubmitError(null);
    setIsSubmitting(true);

    try {
      const res = await fetch('/api/public/union-intake', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          kind: 'club-proposal',
          clubName: trimmedName,
          category,
          proposerName: cleanProposer,
          proposerEmail: cleanEmail,
          studentIdCode: cleanStudentId,
          missionSummary: cleanMission,
        }),
      });

      const payload = (await res.json().catch(() => ({}))) as {
        message?: string;
        errors?: Array<{ message?: string }>;
      };

      if (!res.ok) {
        const fieldError = Array.isArray(payload.errors)
          ? payload.errors[0]?.message
          : undefined;
        throw new Error(fieldError || payload.message || 'Unable to submit club proposal.');
      }

      setSubmittedName(trimmedName);
    } catch (err) {
      setSubmitError(
        err instanceof Error ? err.message : 'Unable to submit club proposal.'
      );
    } finally {
      setIsSubmitting(false);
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
            className="relative z-10 max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-md border border-[#E6E2DA] bg-white p-6 text-[#142438] shadow-xl sm:p-8"
          >
            <div className="mb-6 flex items-center justify-between border-b border-[#E6E2DA] pb-4">
              <h3
                id="register-club-title"
                className="text-[24px] leading-[30px] font-medium text-[#142438]"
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
                <div className="flex items-start gap-3 rounded-md border border-[#364B41]/30 bg-[#DEF7E8] p-4 text-[#364B41]">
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
                    className="pressable rounded-md bg-[#142438] px-6 py-2.5 text-[14px] font-medium text-white hover:bg-[#B98256] hover:text-[#142438] cursor-pointer"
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
                    className="w-full rounded-md border border-[#E6E2DA] px-4 py-2.5 text-[14px] text-[#142438] placeholder:text-[#667085] focus:border-[#B98256] focus:outline-none"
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
                    className="w-full rounded-md border border-[#E6E2DA] px-4 py-2.5 text-[14px] text-[#142438] focus:border-[#B98256] focus:outline-none"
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
                      required
                      disabled={isSubmitting}
                      value={proposerName}
                      onChange={(e) => setProposerName(e.target.value)}
                      placeholder="Full name"
                      className="w-full rounded-md border border-[#E6E2DA] px-3.5 py-2 text-[14px] text-[#142438] placeholder:text-[#667085] focus:border-[#B98256] focus:outline-none disabled:opacity-60"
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
                      required
                      disabled={isSubmitting}
                      value={studentIdCode}
                      onChange={(e) => setStudentIdCode(e.target.value)}
                      placeholder="e.g., NSR/0412/16"
                      className="w-full rounded-md border border-[#E6E2DA] px-3.5 py-2 text-[14px] text-[#142438] placeholder:text-[#667085] focus:border-[#B98256] focus:outline-none disabled:opacity-60"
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
                    required
                    disabled={isSubmitting}
                    value={proposerEmail}
                    onChange={(e) => setProposerEmail(e.target.value)}
                    placeholder="student@amu.edu.et"
                    className="w-full rounded-md border border-[#E6E2DA] px-4 py-2 text-[14px] text-[#142438] placeholder:text-[#667085] focus:border-[#B98256] focus:outline-none disabled:opacity-60"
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
                    disabled={isSubmitting}
                    value={mission}
                    onChange={(e) => setMission(e.target.value)}
                    placeholder="Briefly describe your objectives and founding student members..."
                    className="w-full rounded-md border border-[#E6E2DA] px-4 py-2.5 text-[14px] text-[#142438] placeholder:text-[#667085] focus:border-[#B98256] focus:outline-none disabled:opacity-60"
                  />
                </div>

                {submitError && (
                  <div
                    role="alert"
                    className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-[13px] text-red-700"
                  >
                    {submitError}
                  </div>
                )}

                <div className="flex items-center justify-end gap-3 pt-2">
                  <button
                    type="button"
                    disabled={isSubmitting}
                    onClick={onClose}
                    className="rounded-md border border-[#E6E2DA] px-4 py-2 text-[14px] font-medium text-[#142438] hover:bg-[#F4F0E8] cursor-pointer disabled:opacity-60"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className="pressable inline-flex items-center gap-2 rounded-md bg-[#142438] px-6 py-2.5 text-[14px] font-medium text-white transition-colors hover:bg-[#B98256] hover:text-[#142438] cursor-pointer disabled:cursor-not-allowed disabled:opacity-70"
                  >
                    {isSubmitting && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
                    <span>{isSubmitting ? 'Submitting...' : 'Submit Proposal'}</span>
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
