'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { CALENDAR_MONTHS, CAMPUS_ACTIVITIES } from '../activities-data';

export function ActivitiesCalendarSection() {
  const [viewMode, setViewMode] = useState<'calendar' | 'list'>('calendar');
  const [monthIndex, setMonthIndex] = useState(0);
  const [selectedDay, setSelectedDay] = useState(18);

  const currentMonth = CALENDAR_MONTHS[monthIndex];

  const monthEventsByDay = useMemo(() => {
    const map = new Map<number, typeof CAMPUS_ACTIVITIES[number][]>();
    for (const item of CAMPUS_ACTIVITIES) {
      if (item.calendarDay?.monthKey === currentMonth.key) {
        const list = map.get(item.calendarDay.day) ?? [];
        list.push(item);
        map.set(item.calendarDay.day, list);
      }
    }
    return map;
  }, [currentMonth.key]);

  const selectedDayEvents = monthEventsByDay.get(selectedDay) ?? [];

  const handleMonthStep = (delta: number) => {
    const nextIndex = (monthIndex + delta + CALENDAR_MONTHS.length) % CALENDAR_MONTHS.length;
    const nextMonth = CALENDAR_MONTHS[nextIndex];
    const firstScheduled = CAMPUS_ACTIVITIES.find(
      (item) => item.calendarDay?.monthKey === nextMonth.key
    );
    setMonthIndex(nextIndex);
    setSelectedDay(firstScheduled?.calendarDay?.day ?? 1);
  };

  const upcomingList = CAMPUS_ACTIVITIES.filter((item) => item.timeframe === 'upcoming');

  return (
    <section
      id="event-calendar"
      aria-labelledby="event-calendar-heading"
      className="bg-background py-16 text-foreground md:py-24"
    >
      <div className="mx-auto max-w-7xl px-6 md:px-12">
        <div className="flex flex-col justify-between gap-6 border-b border-border pb-8 md:flex-row md:items-end">
          <div className="flex flex-col gap-1.5">
            <span className="text-[12px] font-semibold uppercase tracking-[1.2px] text-[var(--accent-signal-foreground)]">
              Campus Schedule
            </span>
            <h2
              id="event-calendar-heading"
              className="text-[28px] leading-[34px] font-medium tracking-[-0.015em] text-foreground md:text-[40px] md:leading-[46px]"
            >
              Plan your campus experience.
            </h2>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              aria-pressed={viewMode === 'calendar'}
              onClick={() => setViewMode('calendar')}
              className={`rounded-md px-4 py-2 text-[12px] font-semibold uppercase tracking-[0.6px] transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-signal)] ${
                viewMode === 'calendar'
                  ? 'bg-[#09090D] text-white'
                  : 'border border-border bg-white text-foreground hover:bg-card'
              }`}
            >
              Calendar View
            </button>
            <button
              type="button"
              aria-pressed={viewMode === 'list'}
              onClick={() => setViewMode('list')}
              className={`rounded-md px-4 py-2 text-[12px] font-semibold uppercase tracking-[0.6px] transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-signal)] ${
                viewMode === 'list'
                  ? 'bg-[#09090D] text-white'
                  : 'border border-border bg-white text-foreground hover:bg-card'
              }`}
            >
              List View
            </button>
          </div>
        </div>

        {viewMode === 'calendar' ? (
          <div className="mt-10 grid grid-cols-1 items-start gap-8 lg:grid-cols-12">
            {/* Monthly Grid */}
            <div className="rounded-md border border-border bg-card p-6 lg:col-span-7">
              <div className="mb-6 flex items-center justify-between">
                <button
                  type="button"
                  aria-label="Previous month"
                  onClick={() => handleMonthStep(-1)}
                  className="inline-flex h-10 w-10 items-center justify-center rounded-md border border-border text-foreground transition-colors hover:bg-background cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-signal)]"
                >
                  <ChevronLeft className="h-5 w-5" aria-hidden="true" />
                </button>
                <h3 className="text-[20px] leading-7 font-semibold text-foreground">
                  {currentMonth.label}
                </h3>
                <button
                  type="button"
                  aria-label="Next month"
                  onClick={() => handleMonthStep(1)}
                  className="inline-flex h-10 w-10 items-center justify-center rounded-md border border-border text-foreground transition-colors hover:bg-background cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-signal)]"
                >
                  <ChevronRight className="h-5 w-5" aria-hidden="true" />
                </button>
              </div>

              <div className="grid grid-cols-7 gap-1 border-b border-border pb-2 text-center text-[11px] font-semibold uppercase tracking-[0.8px] text-muted-foreground">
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
                      className={`flex h-10 flex-col items-center justify-center rounded-md text-[14px] tabular-nums transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-signal)] ${
                        isSelected
                          ? 'bg-[#09090D] font-semibold text-white'
                          : 'text-foreground hover:bg-background'
                      }`}
                    >
                      <span>{day}</span>
                      {hasEvent && (
                        <span
                          aria-hidden="true"
                          className="mt-0.5 h-1.5 w-1.5 rounded-full bg-[var(--accent-signal)]"
                        />
                      )}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Selected Date Panel */}
            <div className="flex flex-col gap-3 rounded-md border border-border bg-card p-6 md:p-8 lg:col-span-5">
              <span className="text-[12px] font-semibold uppercase tracking-[1.2px] text-[var(--accent-signal-foreground)]">
                Selected Date
              </span>
              <h3 className="text-[24px] leading-[30px] font-medium text-foreground">
                {currentMonth.monthShort} {selectedDay}, {currentMonth.year}
              </h3>

              <div className="divide-y divide-border border-t border-border">
                {selectedDayEvents.length === 0 ? (
                  <p className="py-5 text-[14px] leading-[22px] text-muted-foreground">
                    No scheduled union activities for this date. Select a copper-marked date to inspect upcoming sessions.
                  </p>
                ) : (
                  selectedDayEvents.map((ev) => (
                    <div key={ev.slug} className="py-4">
                      <span className="text-[11px] font-semibold uppercase tracking-[0.8px] text-[var(--accent-signal-foreground)]">
                        {ev.category} · {ev.status}
                      </span>
                      <p className="mt-1 text-[16px] font-semibold text-foreground">{ev.title}</p>
                      <p className="mt-1 text-[14px] text-muted-foreground">
                        {ev.timeLabel} · {ev.venue}
                      </p>
                      <Link
                        href={`/activities/${ev.slug}`}
                        className="mt-2 inline-block text-[13px] font-medium text-[var(--accent-signal-foreground)] underline underline-offset-4 hover:text-foreground"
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
          <div className="mt-10 divide-y divide-border rounded-md border border-border bg-white px-6">
            {upcomingList.map((ev) => (
              <div
                key={ev.slug}
                className="flex flex-wrap items-center justify-between gap-4 py-5"
              >
                <div>
                  <span className="text-[12px] font-semibold uppercase tracking-[0.8px] text-[var(--accent-signal-foreground)] tabular-nums">
                    {ev.dateLabel} · {ev.timeLabel.split('–')[0].trim()} · {ev.venue}
                  </span>
                  <h3 className="mt-1 text-[16px] font-semibold text-foreground">{ev.title}</h3>
                </div>
                <Link
                  href={`/activities/${ev.slug}`}
                  className="text-[14px] font-medium text-foreground underline decoration-[#3B82F6] underline-offset-4 hover:text-[var(--accent-signal-foreground)]"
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
