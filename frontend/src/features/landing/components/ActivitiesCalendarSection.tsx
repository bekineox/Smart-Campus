'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import {
  CALENDAR_MONTHS,
  CAMPUS_ACTIVITIES,
  type CalendarMonthConfig,
  type CalendarMonthKey,
  type CampusActivityItem,
} from '../activities-data';
import { mergeActivitiesWithCms, useUnionContent } from '../useUnionContent';

const MONTH_FORMATTER = new Intl.DateTimeFormat('en-US', { month: 'long', year: 'numeric' });
const MONTH_SHORT_FORMATTER = new Intl.DateTimeFormat('en-US', { month: 'long' });

function buildCalendarMonthConfig(monthKey: string): CalendarMonthConfig | null {
  const match = monthKey.match(/^(\d{4})-(\d{2})$/);
  if (!match) return null;
  const yearNum = Number(match[1]);
  const monthNum = Number(match[2]);
  if (!Number.isInteger(yearNum) || !Number.isInteger(monthNum) || monthNum < 1 || monthNum > 12) {
    return null;
  }
  const firstDay = new Date(yearNum, monthNum - 1, 1);
  const daysInMonth = new Date(yearNum, monthNum, 0).getDate();
  return {
    key: monthKey as CalendarMonthKey,
    label: MONTH_FORMATTER.format(firstDay),
    monthShort: MONTH_SHORT_FORMATTER.format(firstDay),
    year: String(yearNum),
    daysInMonth,
    leadingEmptyDays: firstDay.getDay(),
  };
}

export function ActivitiesCalendarSection() {
  const { activities: liveActivities } = useUnionContent();
  const mergedActivities = useMemo(
    () => mergeActivitiesWithCms(CAMPUS_ACTIVITIES, liveActivities),
    [liveActivities]
  );

  const calendarMonths = useMemo(() => {
    const byKey = new Map<string, CalendarMonthConfig>();
    for (const m of CALENDAR_MONTHS) {
      byKey.set(m.key, m);
    }
    for (const item of mergedActivities) {
      if (item.timeframe !== 'upcoming' || !item.calendarDay?.monthKey) continue;
      const key = item.calendarDay.monthKey;
      if (!byKey.has(key)) {
        const dynamicConfig = buildCalendarMonthConfig(key);
        if (dynamicConfig) {
          byKey.set(key, dynamicConfig);
        }
      }
    }
    return Array.from(byKey.values()).sort((a, b) => a.key.localeCompare(b.key));
  }, [mergedActivities]);

  const initialSelection = useMemo(() => {
    const firstUpcomingWithDay = mergedActivities
      .filter((item) => item.timeframe === 'upcoming' && item.calendarDay)
      .sort((a, b) => {
        const keyCmp = a.calendarDay!.monthKey.localeCompare(b.calendarDay!.monthKey);
        return keyCmp !== 0 ? keyCmp : a.calendarDay!.day - b.calendarDay!.day;
      })[0];
    if (!firstUpcomingWithDay?.calendarDay) {
      return { monthIndex: 0, day: 1 };
    }
    const idx = calendarMonths.findIndex(
      (m) => m.key === firstUpcomingWithDay.calendarDay!.monthKey
    );
    return {
      monthIndex: idx >= 0 ? idx : 0,
      day: firstUpcomingWithDay.calendarDay.day,
    };
  }, [mergedActivities, calendarMonths]);

  const [viewMode, setViewMode] = useState<'calendar' | 'list'>('calendar');
  const [monthIndex, setMonthIndex] = useState(initialSelection.monthIndex);
  const [selectedDay, setSelectedDay] = useState(initialSelection.day);

  const safeMonthIndex = monthIndex < calendarMonths.length ? monthIndex : 0;
  const currentMonth = calendarMonths[safeMonthIndex] ?? CALENDAR_MONTHS[0];

  const monthEventsByDay = useMemo(() => {
    const map = new Map<number, CampusActivityItem[]>();
    for (const item of mergedActivities) {
      if (item.calendarDay?.monthKey === currentMonth.key) {
        const list = map.get(item.calendarDay.day) ?? [];
        list.push(item);
        map.set(item.calendarDay.day, list);
      }
    }
    return map;
  }, [mergedActivities, currentMonth.key]);

  const selectedDayEvents = monthEventsByDay.get(selectedDay) ?? [];

  const handleMonthStep = (delta: number) => {
    const nextIndex = (safeMonthIndex + delta + calendarMonths.length) % calendarMonths.length;
    const nextMonth = calendarMonths[nextIndex];
    const firstScheduled = mergedActivities.find(
      (item) => item.calendarDay?.monthKey === nextMonth.key
    );
    setMonthIndex(nextIndex);
    setSelectedDay(firstScheduled?.calendarDay?.day ?? 1);
  };

  const upcomingList = useMemo(
    () => mergedActivities.filter((item) => item.timeframe === 'upcoming'),
    [mergedActivities]
  );

  return (
    <section
      id="event-calendar"
      aria-labelledby="event-calendar-heading"
      className="bg-[#F4F0E8] py-16 text-[#142438] md:py-24"
    >
      <div className="mx-auto max-w-7xl px-6 md:px-12">
        <div className="flex flex-col justify-between gap-6 border-b border-[#E6E2DA] pb-8 md:flex-row md:items-end">
          <div className="flex flex-col gap-1.5">
            <span className="text-[12px] font-semibold uppercase tracking-[1.2px] text-[#83542C]">
              Campus Schedule
            </span>
            <h2
              id="event-calendar-heading"
              className="text-[28px] leading-[34px] font-medium tracking-[-0.015em] text-[#142438] md:text-[40px] md:leading-[46px]"
            >
              Plan your campus experience.
            </h2>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              aria-pressed={viewMode === 'calendar'}
              onClick={() => setViewMode('calendar')}
              className={`rounded-md px-4 py-2 text-[12px] font-semibold uppercase tracking-[0.6px] transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B98256] ${
                viewMode === 'calendar'
                  ? 'bg-[#142438] text-white'
                  : 'border border-[#E6E2DA] bg-white text-[#142438] hover:bg-[#FEFCF8]'
              }`}
            >
              Calendar View
            </button>
            <button
              type="button"
              aria-pressed={viewMode === 'list'}
              onClick={() => setViewMode('list')}
              className={`rounded-md px-4 py-2 text-[12px] font-semibold uppercase tracking-[0.6px] transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B98256] ${
                viewMode === 'list'
                  ? 'bg-[#142438] text-white'
                  : 'border border-[#E6E2DA] bg-white text-[#142438] hover:bg-[#FEFCF8]'
              }`}
            >
              List View
            </button>
          </div>
        </div>

        {viewMode === 'calendar' ? (
          <div className="mt-10 grid grid-cols-1 items-start gap-8 lg:grid-cols-12">
            {/* Monthly Grid */}
            <div className="rounded-md border border-[#E6E2DA] bg-white p-6 lg:col-span-7">
              <div className="mb-6 flex items-center justify-between">
                <button
                  type="button"
                  aria-label="Previous month"
                  onClick={() => handleMonthStep(-1)}
                  className="inline-flex h-10 w-10 items-center justify-center rounded-md border border-[#E6E2DA] text-[#142438] transition-colors hover:bg-[#F4F0E8] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B98256]"
                >
                  <ChevronLeft className="h-5 w-5" aria-hidden="true" />
                </button>
                <h3 className="text-[20px] leading-7 font-semibold text-[#142438]">
                  {currentMonth.label}
                </h3>
                <button
                  type="button"
                  aria-label="Next month"
                  onClick={() => handleMonthStep(1)}
                  className="inline-flex h-10 w-10 items-center justify-center rounded-md border border-[#E6E2DA] text-[#142438] transition-colors hover:bg-[#F4F0E8] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B98256]"
                >
                  <ChevronRight className="h-5 w-5" aria-hidden="true" />
                </button>
              </div>

              <div className="grid grid-cols-7 gap-1 border-b border-[#E6E2DA] pb-2 text-center text-[12px] font-semibold uppercase tracking-[0.8px] text-[#667085]">
                <span>Sun</span>
                <span>Mon</span>
                <span>Tue</span>
                <span>Wed</span>
                <span>Thu</span>
                <span>Fri</span>
                <span>Sat</span>
              </div>

              <div className="grid grid-cols-7 gap-1 pt-2">
                {Array.from({ length: currentMonth.leadingEmptyDays }).map((_, idx) => (
                  <div key={`empty-${idx}`} aria-hidden="true" className="h-10" />
                ))}
                {Array.from({ length: currentMonth.daysInMonth }).map((_, idx) => {
                  const day = idx + 1;
                  const hasEvent = monthEventsByDay.has(day);
                  const isSelected = selectedDay === day;
                  return (
                    <button
                      key={day}
                      type="button"
                      onClick={() => setSelectedDay(day)}
                      aria-label={`${currentMonth.monthShort} ${day}, ${currentMonth.year}${hasEvent ? ', has scheduled activity' : ''}`}
                      aria-pressed={isSelected}
                      className={`flex h-10 flex-col items-center justify-center rounded-md text-[14px] tabular-nums transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B98256] ${
                        isSelected
                          ? 'bg-[#142438] font-semibold text-white'
                          : 'text-[#142438] hover:bg-[#F4F0E8]'
                      }`}
                    >
                      <span>{day}</span>
                      {hasEvent && (
                        <span
                          aria-hidden="true"
                          className="mt-0.5 h-1.5 w-1.5 rounded-full bg-[#B98256]"
                        />
                      )}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Selected Date Panel */}
            <div className="flex flex-col gap-3 rounded-md border border-[#E6E2DA] bg-white p-6 md:p-8 lg:col-span-5">
              <span className="text-[12px] font-semibold uppercase tracking-[1.2px] text-[#83542C]">
                Selected Date
              </span>
              <h3 className="text-[24px] leading-[30px] font-medium text-[#142438]">
                {currentMonth.monthShort} {selectedDay}, {currentMonth.year}
              </h3>

              <div className="divide-y divide-[#E6E2DA] border-t border-[#E6E2DA]">
                {selectedDayEvents.length === 0 ? (
                  <p className="py-5 text-[14px] leading-[22px] text-[#667085]">
                    No scheduled union activities for this date. Select a copper-marked date to inspect upcoming sessions.
                  </p>
                ) : (
                  selectedDayEvents.map((ev) => (
                    <div key={ev.slug} className="py-4">
                      <span className="text-[12px] font-semibold uppercase tracking-[0.8px] text-[#364B41]">
                        {ev.category} · {ev.status}
                      </span>
                      <p className="mt-1 text-[16px] font-semibold text-[#142438]">{ev.title}</p>
                      <p className="mt-1 text-[14px] text-[#667085]">
                        {ev.timeLabel} · {ev.venue}
                      </p>
                      <Link
                        href={`/activities/${ev.slug}`}
                        className="mt-2 inline-block text-[13px] font-medium text-[#83542C] underline underline-offset-4 hover:text-[#142438]"
                      >
                        View Details →
                      </Link>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        ) : (
          <div className="mt-10 divide-y divide-[#E6E2DA] rounded-md border border-[#E6E2DA] bg-white px-6">
            {upcomingList.map((ev) => (
              <div
                key={ev.slug}
                className="flex flex-wrap items-center justify-between gap-4 py-5"
              >
                <div>
                  <span className="text-[12px] font-semibold uppercase tracking-[0.8px] text-[#83542C] tabular-nums">
                    {ev.dateLabel} · {ev.timeLabel.split('–')[0].trim()} · {ev.venue}
                  </span>
                  <h3 className="mt-1 text-[16px] font-semibold text-[#142438]">{ev.title}</h3>
                </div>
                <Link
                  href={`/activities/${ev.slug}`}
                  className="text-[14px] font-medium text-[#142438] underline decoration-[#B98256] underline-offset-4 hover:text-[#83542C]"
                >
                  View Details
                </Link>
              </div>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
