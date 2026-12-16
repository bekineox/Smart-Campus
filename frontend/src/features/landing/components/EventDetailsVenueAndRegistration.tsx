'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { AlertCircle, CheckCircle2, Compass, Loader2, MapPin } from 'lucide-react';
import { CAMPUS_ACTIVITIES, CampusActivityItem } from '../activities-data';
import { mergeActivitiesWithCms, useUnionContent } from '../useUnionContent';

const AMU_CAMPUSES = [
  'Main Campus',
  'Chamo Campus',
  'Abaya Campus',
  'Kulfo Campus',
  'Sawla Campus',
  'Nech Sar Campus',
] as const;

export function EventDetailsVenueAndRegistration({ event }: { event: CampusActivityItem }) {
  const { activities: liveActivities } = useUnionContent();
  const [studentName, setStudentName] = useState('');
  const [studentId, setStudentId] = useState('');
  const [campus, setCampus] = useState<string>('Main Campus');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [confirmationPass, setConfirmationPass] = useState<string | null>(null);
  const [directionsOpen, setDirectionsOpen] = useState(false);

  const relatedEvents = useMemo(
    () =>
      mergeActivitiesWithCms(CAMPUS_ACTIVITIES, liveActivities)
        .filter((item) => item.slug !== event.slug && item.timeframe === 'upcoming')
        .slice(0, 2),
    [liveActivities, event.slug]
  );

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;

    const cleanedName = studentName.trim();
    const cleanedId = studentId.trim().toUpperCase();
    if (cleanedName.length < 2) {
      setSubmitError('Please enter your full name.');
      return;
    }
    if (cleanedId.length < 3) {
      setSubmitError('Please enter your valid AMU Student ID.');
      return;
    }

    setSubmitError(null);
    setConfirmationPass(null);
    setIsSubmitting(true);

    try {
      const res = await fetch('/api/public/union-intake', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          kind: 'activity-registration',
          activitySlugOrId: event.slug,
          activityTitle: event.title,
          studentName: cleanedName,
          studentIdCode: cleanedId,
          campus,
        }),
      });

      const payload = (await res.json().catch(() => ({}))) as {
        message?: string;
        errors?: Array<{ message?: string }>;
        alreadyRegistered?: boolean;
      };

      if (!res.ok) {
        const fieldError = Array.isArray(payload.errors)
          ? payload.errors[0]?.message
          : undefined;
        throw new Error(
          fieldError || payload.message || 'Unable to complete registration. Please try again.'
        );
      }

      setConfirmationPass(
        payload.alreadyRegistered
          ? `${cleanedId} is already registered for ${event.title}.`
          : `Registration confirmed for ${cleanedName} (${cleanedId} · ${campus}). Check your university email for your entry pass.`
      );
      setStudentName('');
      setStudentId('');
    } catch (err) {
      setSubmitError(
        err instanceof Error
          ? err.message
          : 'Unable to complete registration. Please try again.'
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <>
      {/* SECTION D & E — VENUE & SEAT REGISTRATION (PURE WHITE) */}
      <section id="event-registration" className="bg-white py-16 text-[#142438] md:py-24">
        <div className="mx-auto grid max-w-7xl grid-cols-1 items-start gap-10 px-6 md:px-12 lg:grid-cols-12">
          {/* Venue & Map */}
          <div className="flex flex-col gap-4 lg:col-span-6">
            <span className="text-[12px] font-semibold uppercase tracking-[1.2px] text-[#364B41]">
              Venue &amp; Location
            </span>
            <h2 className="text-[24px] leading-[30px] font-medium text-[#142438] md:text-[32px] md:leading-[38px]">
              {event.venue}
            </h2>
            <p className="text-[16px] leading-[26px] text-[#667085]">{event.campusLocation}</p>

            <div className="flex aspect-[16/9] flex-col items-center justify-center gap-2 rounded-md border border-[#E6E2DA] bg-[#F4F0E8] p-8 text-center">
              <MapPin className="h-10 w-10 text-[#223146]" aria-hidden="true" />
              <span className="text-[16px] font-semibold text-[#142438]">
                {event.venue} · Arba Minch University
              </span>
              <span className="text-[13px] text-[#667085]">
                Central Student Union &amp; Academic Corridor (Walkable from Main Gate)
              </span>
            </div>

            <div>
              <button
                type="button"
                aria-expanded={directionsOpen}
                onClick={() => setDirectionsOpen((prev) => !prev)}
                className="pressable inline-flex items-center gap-2 rounded-md border border-[#142438] px-5 py-2.5 text-[14px] font-medium text-[#142438] transition-colors hover:bg-[#142438] hover:text-white cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#142438]"
              >
                <Compass className="h-4 w-4" aria-hidden="true" />
                <span>{directionsOpen ? 'Hide Campus Directions' : 'Get Campus Directions'}</span>
              </button>

              {directionsOpen && (
                <div className="mt-3 rounded-md border border-[#E6E2DA] bg-[#F4F0E8] p-4 text-[14px] leading-[22px] text-[#223146]">
                  From Main Campus Gate, walk straight past the Administration Square for 4 minutes toward the Library Promenade. Shuttle drop-offs from Chamo, Kulfo, Abaya, and Nech Sar run every 20 minutes starting 1 hour before opening.
                </div>
              )}
            </div>
          </div>

          {/* Registration Card */}
          <div className="flex flex-col gap-6 rounded-md border border-[#E6E2DA] bg-[#F4F0E8] p-6 md:p-8 lg:col-span-6">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E6E2DA] pb-4">
              <div>
                <span className="text-[12px] font-semibold uppercase tracking-[1.2px] text-[#83542C]">
                  Registration
                </span>
                <h2 className="text-[24px] leading-[30px] font-medium text-[#142438] md:text-[32px] md:leading-[38px]">
                  Reserve your seat
                </h2>
              </div>
              <span className="rounded-md bg-[#DEF7E8] px-2.5 py-1 text-[11px] font-semibold uppercase tracking-[0.8px] text-[#364B41]">
                Free Registration
              </span>
            </div>

            <p className="text-[14px] leading-[22px] text-[#223146]">{event.participationModel}</p>

            <form onSubmit={handleSubmit} className="flex flex-col gap-4">
              <div>
                <label
                  htmlFor="reg-student-name"
                  className="mb-1.5 block text-[12px] font-semibold uppercase tracking-[0.8px] text-[#142438]"
                >
                  Full Name
                </label>
                <input
                  id="reg-student-name"
                  type="text"
                  required
                  disabled={isSubmitting}
                  value={studentName}
                  onChange={(e) => setStudentName(e.target.value)}
                  placeholder="Enter your full name"
                  className="w-full rounded-md border border-[#E6E2DA] bg-white px-4 py-2.5 text-[14px] text-[#142438] focus:border-[#B98256] focus:outline-none disabled:opacity-60"
                />
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="reg-student-id"
                    className="mb-1.5 block text-[12px] font-semibold uppercase tracking-[0.8px] text-[#142438]"
                  >
                    AMU Student ID
                  </label>
                  <input
                    id="reg-student-id"
                    type="text"
                    required
                    disabled={isSubmitting}
                    value={studentId}
                    onChange={(e) => setStudentId(e.target.value)}
                    placeholder="e.g., AMU/1234/16"
                    className="w-full rounded-md border border-[#E6E2DA] bg-white px-4 py-2.5 text-[14px] text-[#142438] focus:border-[#B98256] focus:outline-none disabled:opacity-60"
                  />
                </div>
                <div>
                  <label
                    htmlFor="reg-campus"
                    className="mb-1.5 block text-[12px] font-semibold uppercase tracking-[0.8px] text-[#142438]"
                  >
                    Campus
                  </label>
                  <select
                    id="reg-campus"
                    disabled={isSubmitting}
                    value={campus}
                    onChange={(e) => setCampus(e.target.value)}
                    className="w-full rounded-md border border-[#E6E2DA] bg-white px-4 py-2.5 text-[14px] text-[#142438] focus:border-[#B98256] focus:outline-none disabled:opacity-60"
                  >
                    {AMU_CAMPUSES.map((item) => (
                      <option key={item} value={item}>
                        {item}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {submitError && (
                <div
                  role="alert"
                  className="flex items-start gap-2.5 rounded-md border border-red-200 bg-red-50 p-3.5 text-[13px] leading-[20px] text-red-700"
                >
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>{submitError}</span>
                </div>
              )}

              {confirmationPass && (
                <div
                  role="status"
                  className="flex items-start gap-2.5 rounded-md border border-[#758C80]/40 bg-[#DEF7E8] p-3.5 text-[13px] leading-[20px] text-[#364B41]"
                >
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>{confirmationPass}</span>
                </div>
              )}

              <div className="flex justify-end pt-2">
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="pressable inline-flex items-center gap-2 rounded-md bg-[#B98256] px-7 py-3.5 text-[14px] font-medium tracking-[0.2px] text-[#142438] transition-colors duration-150 hover:bg-[#83542C] hover:text-white cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#142438] disabled:cursor-not-allowed disabled:opacity-70"
                >
                  {isSubmitting && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
                  <span>{isSubmitting ? 'Confirming...' : 'Confirm Registration'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      </section>

      {/* SECTION F — RELATED UPCOMING ACTIVITIES (WARM IVORY) */}
      <section className="border-t border-[#E6E2DA] bg-[#F4F0E8] py-16 text-[#142438] md:py-24">
        <div className="mx-auto max-w-7xl px-6 md:px-12">
          <div className="mb-10 flex items-center justify-between border-b border-[#E6E2DA] pb-6">
            <h2 className="text-[24px] leading-[30px] font-medium text-[#142438] md:text-[32px] md:leading-[38px]">
              Related upcoming activities
            </h2>
            <Link
              href="/activities"
              className="text-[14px] font-medium text-[#83542C] underline-offset-4 hover:underline"
            >
              All Activities
            </Link>
          </div>

          <div className="grid grid-cols-1 gap-8 md:grid-cols-2">
            {relatedEvents.map((rel) => (
              <Link
                key={rel.slug}
                href={`/activities/${rel.slug}`}
                className="group flex flex-col gap-3 rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B98256]"
              >
                <div className="overflow-hidden rounded-md border border-[#E6E2DA]">
                  <img
                    src={rel.image}
                    alt={rel.imageAlt}
                    className="aspect-[16/9] w-full object-cover transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] pointer-fine:group-hover:scale-105"
                  />
                </div>
                <span className="text-[12px] font-semibold uppercase tracking-[1px] text-[#83542C]">
                  {rel.category} · {rel.dateLabel}
                </span>
                <h3 className="text-[22px] leading-[28px] font-medium text-[#142438] transition-colors group-hover:text-[#83542C]">
                  {rel.title}
                </h3>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* Mobile Sticky Registration Bar */}
      <div className="fixed inset-x-0 bottom-0 z-30 flex items-center justify-between gap-4 border-t border-[#38485D] bg-[#142438] px-4 py-3 md:hidden">
        <div className="flex flex-col">
          <span className="text-[11px] font-semibold uppercase tracking-[1px] text-[#FFEDE3]">
            Free Registration
          </span>
          <span className="text-[14px] font-medium text-white">{event.shortTitle}</span>
        </div>
        <a
          href="#event-registration"
          className="pressable shrink-0 rounded-md bg-[#B98256] px-5 py-2 text-[14px] font-medium text-[#142438]"
        >
          Register
        </a>
      </div>
    </>
  );
}
