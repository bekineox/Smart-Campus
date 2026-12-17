'use client';

import React, { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { AlertCircle, ArrowRight, Check, CheckCircle2, Loader2, X } from 'lucide-react';
import {
  EASE_OUT,
  VIEWPORT_ONCE,
  cardReveal,
  editorialMedia,
  fadeUp,
  staggerContainer,
} from '@/features/landing/union-data';
import { useUnionBlock, useUnionContent } from '@/features/landing/useUnionContent';

const AMU_CAMPUSES = [
  'Main Campus',
  'Chamo Campus',
  'Abaya Campus',
  'Kulfo Campus',
  'Sawla Campus',
  'Nech Sar Campus',
] as const;

const DEFAULT_HOME_EVENTS = {
  eyebrow: 'EVENTS & ACTIVITIES',
  headline: 'Life beyond the classroom.',
  ctaLabel: 'All Activities & Calendar',
  ctaHref: '/activities',
  secondaryCtaLabel: 'Past Highlights',
  secondaryCtaHref: '/activities/past',
  imageUrl: '/images/union/event-festival.jpg',
  imageAlt: 'Evening student symposium and cultural gathering at the campus amphitheater',
  meta: {
    calloutTitle: 'Nech Sar Student Culture & Ideas Festival',
    calloutDescription:
      'An evening of student-led talks, acoustic performances, and cross-faculty exhibitions celebrating creativity across all AMU campuses.',
    tag: 'Featured · Cultural & Innovation',
    subtitle: 'Nov 14 · Main Campus Amphitheater',
    items: [
      {
        id: 'evt-assembly',
        tag: 'Leadership',
        subtitle: 'Nov 20 · Senate Hall',
        title: 'Annual Student Assembly & Town Hall',
        description: 'Open floor with executive delegates on semester priorities and campus welfare.',
        imageUrl: '/images/union/activities-symposium.jpg',
        imageAlt: 'Student leaders speaking at the Annual Student Assembly in Senate Hall',
      },
      {
        id: 'evt-hackathon',
        tag: 'Technology',
        subtitle: 'Nov 28 · Engineering Block',
        title: 'Water & Climate Hackathon',
        description: '48-hour interdisciplinary build sprint focused on Rift Valley sustainability.',
        imageUrl: '/images/union/activities-workshop.jpg',
        imageAlt: 'Engineering and computing teams collaborating during the campus hackathon',
      },
      {
        id: 'evt-athletics',
        tag: 'Sports',
        subtitle: 'Dec 05 · Main Stadium',
        title: 'Inter-College Athletics Cup',
        description: 'Track, football, and volleyball finals uniting all six university campuses.',
        imageUrl: '/images/union/activities-athletics.jpg',
        imageAlt: 'AMU student athletes competing at the Main Stadium track',
      },
    ],
  },
};

const UPCOMING_LIST = [
  {
    id: 'evt-assembly',
    slug: 'student-leadership-governance-symposium',
    tag: 'Leadership',
    tagColor: 'text-[#83542C]',
    meta: 'Nov 20 · Senate Hall',
    title: 'Annual Student Assembly & Town Hall',
    description:
      'Open floor with executive delegates on semester priorities and campus welfare.',
    image: '/images/union/activities-symposium.jpg',
    imageAlt: 'Student leaders speaking at the Annual Student Assembly in Senate Hall',
    cta: 'Reserve Seat',
    savedCta: 'Seat Reserved',
  },
  {
    id: 'evt-hackathon',
    slug: 'rift-valley-innovation-challenge',
    tag: 'Technology',
    tagColor: 'text-[#364B41]',
    meta: 'Nov 28 · Engineering Block',
    title: 'Water & Climate Hackathon',
    description:
      '48-hour interdisciplinary build sprint focused on Rift Valley sustainability.',
    image: '/images/union/activities-workshop.jpg',
    imageAlt: 'Engineering and computing teams collaborating during the campus hackathon',
    cta: 'Register Team',
    savedCta: 'Team Registered',
  },
  {
    id: 'evt-athletics',
    slug: 'inter-college-athletics-football-cup',
    tag: 'Sports',
    tagColor: 'text-[#83542C]',
    meta: 'Dec 05 · Main Stadium',
    title: 'Inter-College Athletics Cup',
    description:
      'Track, football, and volleyball finals uniting all six university campuses.',
    image: '/images/union/activities-athletics.jpg',
    imageAlt: 'AMU student athletes competing at the Main Stadium track',
    cta: 'Register Spot',
    savedCta: 'Spot Reserved',
  },
] as const;

interface ActiveEventTarget {
  id: string;
  slug: string;
  title: string;
  tag: string;
  meta: string;
}

export function EventsActivitiesSection() {
  const reduceMotion = useReducedMotion();
  const eventsBlock = useUnionBlock('home', 'events', DEFAULT_HOME_EVENTS);
  const { activities: liveActivities } = useUnionContent();
  const [registeredPasses, setRegisteredPasses] = useState<Record<string, string>>({});
  const [activeEvent, setActiveEvent] = useState<ActiveEventTarget | null>(null);
  const [studentName, setStudentName] = useState('');
  const [studentIdCode, setStudentIdCode] = useState('');
  const [campus, setCampus] = useState<string>('Main Campus');
  const [email, setEmail] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const nameInputRef = useRef<HTMLInputElement>(null);

  const featuredLive = liveActivities.find((a) => a.featured && a.timeframe === 'upcoming');
  const featuredEvent: ActiveEventTarget = {
    id: 'evt-festival',
    slug: featuredLive?.slug || 'nech-sar-culture-ideas-festival',
    title:
      eventsBlock.meta?.calloutTitle ||
      featuredLive?.title ||
      DEFAULT_HOME_EVENTS.meta.calloutTitle,
    tag: eventsBlock.meta?.tag || DEFAULT_HOME_EVENTS.meta.tag,
    meta: eventsBlock.meta?.subtitle || DEFAULT_HOME_EVENTS.meta.subtitle,
  };

  const upcomingEvents = (eventsBlock.meta?.items ?? DEFAULT_HOME_EVENTS.meta.items).map(
    (item, idx) => {
      const def = UPCOMING_LIST[idx % UPCOMING_LIST.length];
      const liveMatch = liveActivities.find(
        (act) => act.slug === def.slug || act.title.toLowerCase() === item.title.toLowerCase()
      );
      return {
        id: item.id || def.id,
        slug: liveMatch?.slug || def.slug,
        tag: item.tag || def.tag,
        tagColor: idx % 2 === 1 ? 'text-[#364B41]' : 'text-[#83542C]',
        meta: item.subtitle || def.meta,
        title: item.title,
        description: item.description || def.description,
        image: item.imageUrl || def.image,
        imageAlt: item.imageAlt || def.imageAlt,
        cta: def.cta,
        savedCta: def.savedCta,
      };
    }
  );

  useEffect(() => {
    if (!activeEvent) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const focusTimer = window.setTimeout(() => nameInputRef.current?.focus(), 20);
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setActiveEvent(null);
    };
    document.addEventListener('keydown', onKeyDown);
    return () => {
      window.clearTimeout(focusTimer);
      document.body.style.overflow = prevOverflow;
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [activeEvent]);

  const openRegistrationModal = (target: ActiveEventTarget) => {
    setSubmitError(null);
    setActiveEvent(target);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeEvent || isSubmitting) return;

    const cleanName = studentName.trim();
    const cleanId = studentIdCode.trim().toUpperCase();
    const cleanEmail = email.trim();

    if (cleanName.length < 2) {
      setSubmitError('Please enter your full name.');
      return;
    }
    if (cleanId.length < 3) {
      setSubmitError('Please enter your valid AMU Student ID.');
      return;
    }

    setSubmitError(null);
    setIsSubmitting(true);

    try {
      const res = await fetch('/api/public/union-intake', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          kind: 'activity-registration',
          activitySlugOrId: activeEvent.slug,
          activityTitle: activeEvent.title,
          studentName: cleanName,
          studentIdCode: cleanId,
          campus,
          ...(cleanEmail ? { email: cleanEmail } : {}),
        }),
      });

      const payload = (await res.json().catch(() => ({}))) as {
        message?: string;
        errors?: Array<{ message?: string }>;
        alreadyRegistered?: boolean;
        activityTitle?: string;
      };

      if (!res.ok) {
        const fieldError = Array.isArray(payload.errors)
          ? payload.errors[0]?.message
          : undefined;
        throw new Error(
          fieldError || payload.message || 'Unable to complete event registration.'
        );
      }

      const passText = payload.alreadyRegistered
        ? `${cleanId} is already registered for ${payload.activityTitle || activeEvent.title}.`
        : `Registration confirmed for ${cleanName} (${cleanId} · ${campus}).`;

      setRegisteredPasses((prev) => ({
        ...prev,
        [activeEvent.id]: passText,
      }));
      setStudentName('');
      setStudentIdCode('');
      setEmail('');
    } catch (err) {
      setSubmitError(
        err instanceof Error ? err.message : 'Unable to complete event registration.'
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const festivalRegistered = Boolean(registeredPasses[featuredEvent.id]);
  const activeConfirmation = activeEvent ? registeredPasses[activeEvent.id] : null;

  return (
    <section
      id="activities"
      aria-labelledby="activities-heading"
      className="bg-white py-16 text-[#142438] md:py-24"
    >
      <motion.div
        initial={reduceMotion ? false : 'hidden'}
        whileInView="visible"
        viewport={VIEWPORT_ONCE}
        variants={staggerContainer}
        className="mx-auto max-w-7xl px-6 md:px-12"
      >
        <motion.div variants={fadeUp} className="mb-12 flex flex-col justify-between gap-6 md:flex-row md:items-end">
          <div className="flex max-w-2xl flex-col gap-2">
            <span className="text-[12px] leading-4 font-semibold uppercase tracking-[1.2px] text-[#83542C]">
              {eventsBlock.eyebrow}
            </span>
            <h2
              id="activities-heading"
              className="text-balance text-[28px] leading-[34px] font-medium tracking-[-0.25px] text-[#142438] md:text-[40px] md:leading-[46px] md:tracking-[-0.5px]"
            >
              {eventsBlock.headline}
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-4">
            <Link
              href={eventsBlock.ctaHref}
              className="icon-nudge inline-flex items-center gap-1.5 text-[14px] font-medium text-[#142438] underline decoration-[#B98256] underline-offset-4 transition-colors hover:text-[#83542C]"
            >
              <span>{eventsBlock.ctaLabel}</span>
              <ArrowRight className="h-4 w-4 transition-transform" aria-hidden="true" />
            </Link>
            <Link
              href={eventsBlock.secondaryCtaHref}
              className="text-[14px] font-medium text-[#667085] transition-colors hover:text-[#142438]"
            >
              {eventsBlock.secondaryCtaLabel}
            </Link>
          </div>
        </motion.div>

        <div className="grid grid-cols-1 items-start gap-8 lg:grid-cols-12">
          {/* Featured Event (7 cols) */}
          <motion.article variants={editorialMedia} className="group flex flex-col gap-6 lg:col-span-7">
            <div className="overflow-hidden rounded-md">
              <img
                src={eventsBlock.imageUrl}
                alt={eventsBlock.imageAlt}
                className="media-zoom aspect-[16/9] w-full object-cover"
              />
            </div>

            <div className="flex flex-wrap items-center gap-4">
              <span className="text-[12px] leading-4 font-semibold uppercase tracking-[1.2px] text-[#364B41]">
                {featuredEvent.tag}
              </span>
              <span className="text-[14px] leading-[22px] tabular-nums text-[#667085]">
                {featuredEvent.meta}
              </span>
            </div>

            <h3 className="text-[24px] leading-[30px] font-medium tracking-[-0.2px] text-[#142438] md:text-[32px] md:leading-[38px] md:tracking-[-0.25px]">
              {featuredEvent.title}
            </h3>

            <p className="max-w-prose text-[16px] leading-[26px] text-[#667085]">
              {eventsBlock.meta?.calloutDescription}
            </p>

            <div className="flex flex-wrap items-center gap-4">
              <button
                type="button"
                onClick={() => openRegistrationModal(featuredEvent)}
                aria-pressed={festivalRegistered}
                className={`pressable inline-flex items-center justify-center gap-2 rounded-md px-6 py-4 text-[14px] leading-5 font-medium tracking-[0.2px] transition-colors duration-150 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#142438] ${
                  festivalRegistered
                    ? 'bg-[#364B41] text-[#DEF7E8]'
                    : 'bg-[#142438] text-white hover:bg-[#B98256] hover:text-[#142438]'
                }`}
              >
                {festivalRegistered ? (
                  <>
                    <Check className="h-4 w-4" aria-hidden="true" />
                    <span>Registered for Festival</span>
                  </>
                ) : (
                  <span>Register for Festival</span>
                )}
              </button>
              <Link
                href={`/activities/${featuredEvent.slug}`}
                className="icon-nudge inline-flex items-center gap-1.5 text-[14px] font-medium text-[#142438] underline decoration-[#B98256] underline-offset-4 transition-colors hover:text-[#83542C]"
              >
                <span>Event details</span>
                <ArrowRight className="h-4 w-4 transition-transform" aria-hidden="true" />
              </Link>
            </div>
          </motion.article>

          {/* Upcoming Events List (5 cols) */}
          <motion.div variants={staggerContainer} className="flex flex-col divide-y divide-[#E6E2DA] border-t border-[#E6E2DA] lg:col-span-5">
            {upcomingEvents.map((evt) => {
              const isRegistered = Boolean(registeredPasses[evt.id]);
              return (
                <motion.article
                  variants={cardReveal}
                  key={evt.id}
                  className="group flex flex-col gap-4 py-6 sm:flex-row sm:items-start"
                >
                  <div className="h-36 w-full shrink-0 overflow-hidden rounded-md border border-[#E6E2DA] sm:h-28 sm:w-32">
                    <img
                      src={evt.image}
                      alt={evt.imageAlt}
                      className="media-zoom h-full w-full object-cover"
                    />
                  </div>
                  <div className="flex flex-1 flex-col gap-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className={`text-[12px] leading-4 font-semibold uppercase tracking-[1.2px] ${evt.tagColor}`}
                      >
                        {evt.tag}
                      </span>
                      <span className="text-[14px] leading-[22px] tabular-nums text-[#667085]">
                        {evt.meta}
                      </span>
                    </div>
                    <h3 className="text-balance text-[20px] leading-7 font-semibold tracking-[-0.1px] text-[#142438]">
                      <Link
                        href={`/activities/${evt.slug}`}
                        className="transition-colors hover:text-[#83542C]"
                      >
                        {evt.title}
                      </Link>
                    </h3>
                    <p className="text-[14px] leading-[22px] text-[#667085]">{evt.description}</p>
                    <div className="mt-1 flex flex-wrap items-center gap-4">
                      <button
                        type="button"
                        onClick={() =>
                          openRegistrationModal({
                            id: evt.id,
                            slug: evt.slug,
                            title: evt.title,
                            tag: evt.tag,
                            meta: evt.meta,
                          })
                        }
                        aria-pressed={isRegistered}
                        className="icon-nudge-group inline-flex w-fit items-center gap-1.5 text-[14px] font-medium tracking-[0.2px] text-[#142438] transition-colors duration-150 hover:text-[#83542C] cursor-pointer"
                      >
                        {isRegistered ? (
                          <>
                            <Check className="h-4 w-4 text-[#364B41]" aria-hidden="true" />
                            <span className="text-[#364B41]">{evt.savedCta}</span>
                          </>
                        ) : (
                          <>
                            <span>{evt.cta}</span>
                            <ArrowRight className="icon-nudge h-4 w-4" aria-hidden="true" />
                          </>
                        )}
                      </button>
                      <Link
                        href={`/activities/${evt.slug}`}
                        className="text-[13px] font-medium text-[#667085] underline decoration-[#E6E2DA] underline-offset-4 transition-colors hover:text-[#142438] hover:decoration-[#B98256]"
                      >
                        Details
                      </Link>
                    </div>
                  </div>
                </motion.article>
              );
            })}
          </motion.div>
        </div>
      </motion.div>

      <AnimatePresence>
        {activeEvent && (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center p-4"
            role="dialog"
            aria-modal="true"
            aria-labelledby="quick-event-reg-title"
          >
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2, ease: EASE_OUT }}
              onClick={() => setActiveEvent(null)}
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
              <div className="flex items-start justify-between gap-4 border-b border-[#E6E2DA] pb-4">
                <div>
                  <span className="text-[12px] font-semibold uppercase tracking-[1px] text-[#83542C]">
                    {activeEvent.tag} · {activeEvent.meta}
                  </span>
                  <h3
                    id="quick-event-reg-title"
                    className="mt-1 text-[22px] leading-[28px] font-medium text-[#142438]"
                  >
                    {activeEvent.title}
                  </h3>
                </div>
                <button
                  type="button"
                  aria-label="Close event registration"
                  onClick={() => setActiveEvent(null)}
                  className="rounded-md p-1.5 text-[#667085] transition-colors hover:bg-[#F4F0E8] hover:text-[#142438] cursor-pointer"
                >
                  <X className="h-5 w-5" aria-hidden="true" />
                </button>
              </div>

              {activeConfirmation ? (
                <div className="mt-6 space-y-5">
                  <div
                    role="status"
                    className="flex items-start gap-2.5 rounded-md border border-[#364B41]/30 bg-[#DEF7E8] p-4 text-[14px] leading-[22px] text-[#142438]"
                  >
                    <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-[#364B41]" aria-hidden="true" />
                    <span>{activeConfirmation}</span>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                    <Link
                      href={`/activities/${activeEvent.slug}`}
                      onClick={() => setActiveEvent(null)}
                      className="text-[13px] font-medium text-[#142438] underline decoration-[#B98256] underline-offset-4 hover:text-[#83542C]"
                    >
                      View full event schedule
                    </Link>
                    <button
                      type="button"
                      onClick={() => setActiveEvent(null)}
                      className="pressable rounded-md bg-[#142438] px-5 py-2.5 text-[14px] font-medium text-white transition-colors hover:bg-[#B98256] hover:text-[#142438] cursor-pointer"
                    >
                      Done
                    </button>
                  </div>
                </div>
              ) : (
                <form onSubmit={handleSubmit} className="mt-5 flex flex-col gap-4">
                  <div>
                    <label
                      htmlFor="home-evt-name"
                      className="mb-1.5 block text-[12px] font-semibold uppercase tracking-[0.8px] text-[#142438]"
                    >
                      Full Name
                    </label>
                    <input
                      ref={nameInputRef}
                      id="home-evt-name"
                      type="text"
                      required
                      disabled={isSubmitting}
                      value={studentName}
                      onChange={(e) => setStudentName(e.target.value)}
                      placeholder="Enter your full name"
                      className="w-full rounded-md border border-[#E6E2DA] bg-[#F4F0E8]/60 px-4 py-2.5 text-[14px] text-[#142438] focus:border-[#B98256] focus:bg-white focus:outline-none disabled:opacity-60"
                    />
                  </div>

                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div>
                      <label
                        htmlFor="home-evt-student-id"
                        className="mb-1.5 block text-[12px] font-semibold uppercase tracking-[0.8px] text-[#142438]"
                      >
                        AMU Student ID
                      </label>
                      <input
                        id="home-evt-student-id"
                        type="text"
                        required
                        disabled={isSubmitting}
                        value={studentIdCode}
                        onChange={(e) => setStudentIdCode(e.target.value)}
                        placeholder="NSR/1234/15"
                        className="w-full rounded-md border border-[#E6E2DA] bg-[#F4F0E8]/60 px-4 py-2.5 text-[14px] uppercase text-[#142438] focus:border-[#B98256] focus:bg-white focus:outline-none disabled:opacity-60"
                      />
                    </div>

                    <div>
                      <label
                        htmlFor="home-evt-campus"
                        className="mb-1.5 block text-[12px] font-semibold uppercase tracking-[0.8px] text-[#142438]"
                      >
                        Campus
                      </label>
                      <select
                        id="home-evt-campus"
                        disabled={isSubmitting}
                        value={campus}
                        onChange={(e) => setCampus(e.target.value)}
                        className="w-full rounded-md border border-[#E6E2DA] bg-[#F4F0E8]/60 px-3 py-2.5 text-[14px] text-[#142438] focus:border-[#B98256] focus:bg-white focus:outline-none disabled:opacity-60"
                      >
                        {AMU_CAMPUSES.map((c) => (
                          <option key={c} value={c}>
                            {c}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div>
                    <label
                      htmlFor="home-evt-email"
                      className="mb-1.5 block text-[12px] font-semibold uppercase tracking-[0.8px] text-[#142438]"
                    >
                      Email (Optional)
                    </label>
                    <input
                      id="home-evt-email"
                      type="email"
                      disabled={isSubmitting}
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="student@amu.edu.et"
                      className="w-full rounded-md border border-[#E6E2DA] bg-[#F4F0E8]/60 px-4 py-2.5 text-[14px] text-[#142438] focus:border-[#B98256] focus:bg-white focus:outline-none disabled:opacity-60"
                    />
                  </div>

                  {submitError && (
                    <p
                      role="alert"
                      className="inline-flex items-center gap-2 rounded-md border border-red-200 bg-red-50 px-3 py-2 text-[13px] text-red-700"
                    >
                      <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
                      <span>{submitError}</span>
                    </p>
                  )}

                  <div className="mt-2 flex flex-wrap items-center justify-between gap-3 border-t border-[#E6E2DA] pt-4">
                    <Link
                      href={`/activities/${activeEvent.slug}`}
                      onClick={() => setActiveEvent(null)}
                      className="text-[13px] font-medium text-[#667085] underline underline-offset-4 hover:text-[#142438]"
                    >
                      Full event details
                    </Link>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        disabled={isSubmitting}
                        onClick={() => setActiveEvent(null)}
                        className="rounded-md border border-[#E6E2DA] px-4 py-2.5 text-[14px] font-medium text-[#142438] transition-colors hover:bg-[#F4F0E8] cursor-pointer disabled:opacity-60"
                      >
                        Cancel
                      </button>
                      <button
                        type="submit"
                        disabled={isSubmitting}
                        className="pressable inline-flex items-center gap-2 rounded-md bg-[#142438] px-5 py-2.5 text-[14px] font-medium text-white transition-colors hover:bg-[#B98256] hover:text-[#142438] cursor-pointer disabled:cursor-not-allowed disabled:opacity-70"
                      >
                        {isSubmitting && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
                        <span>{isSubmitting ? 'Registering...' : 'Confirm Registration'}</span>
                      </button>
                    </div>
                  </div>
                </form>
              )}
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </section>
  );
}
