'use client';

import React, { useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  Clock,
  MapPin,
  Video,
  User,
  Calendar,
  Sparkles,
} from 'lucide-react';
import { ScheduleEvent } from '../types';
import { cn } from '@/lib/utils';

interface ScheduleTimetableProps {
  events: ScheduleEvent[];
  onSelectEvent: (event: ScheduleEvent) => void;
}

export function ScheduleTimetable({ events, onSelectEvent }: ScheduleTimetableProps) {
  const [viewMode, setViewMode] = useState<'Day' | 'Week' | 'Month' | 'Year'>('Week');
  const [currentWeekOffset, setCurrentWeekOffset] = useState(0);
  const [timezone, setTimezone] = useState('Kyiv 16:24 (GMT+2)');
  const [isTimezoneOpen, setIsTimezoneOpen] = useState(false);

  // Time slots from 08:00 to 22:00 matching mockup
  const timeSlots = [
    '08:00',
    '09:00',
    '10:00',
    '11:00',
    '12:00',
    '13:00',
    '14:00',
    '15:00',
    '16:00',
    '17:00',
    '18:00',
    '19:00',
    '20:00',
    '21:00',
    '22:00',
  ];

  // Days column header matching mockup (11 Sun to 17 Sat)
  const days = [
    { dayNumber: 11, dayName: 'Sun', dayIndex: 0 },
    { dayNumber: 12, dayName: 'Mon', dayIndex: 1, isToday: true },
    { dayNumber: 13, dayName: 'Tue', dayIndex: 2 },
    { dayNumber: 14, dayName: 'Wed', dayIndex: 3 },
    { dayNumber: 15, dayName: 'Thu', dayIndex: 4 },
    { dayNumber: 16, dayName: 'Fri', dayIndex: 5 },
    { dayNumber: 17, dayName: 'Sat', dayIndex: 6 },
  ];

  const getEventBadgeStyles = (colorTheme: ScheduleEvent['colorTheme']) => {
    switch (colorTheme) {
      case 'pink':
        return 'bg-[#FFB4C0] text-[#9A1E34] hover:bg-[#FFA5B3]';
      case 'purple':
        return 'bg-[#BAC3FE] text-[#2C3891] hover:bg-[#AAB4FD]';
      case 'yellow':
        return 'bg-[#E3F578] text-[#556908] hover:bg-[#D8EC65]';
      case 'teal':
        return 'bg-[#7DE7D1] text-[#0A6451] hover:bg-[#68DFB6]';
      default:
        return 'bg-slate-200 text-slate-800';
    }
  };

  return (
    <div className="space-y-4">
      {/* Schedule Header */}
      <div className="flex items-center justify-between">
        <h2 className="text-2xl font-bold tracking-tight text-slate-900">Schedule</h2>
      </div>

      {/* Main Schedule Container */}
      <div className="rounded-[22px] border border-slate-100 bg-white p-5 sm:p-7 shadow-[0_4px_25px_rgba(0,0,0,0.03)]">
        {/* Navigation & Controls Bar matching mockup */}
        <div className="flex flex-col gap-4 border-b border-slate-100 pb-5 sm:flex-row sm:items-center sm:justify-between">
          {/* Left: Month Navigator */}
          <div className="flex items-center gap-2">
            <button
              onClick={() => setCurrentWeekOffset((prev) => prev - 1)}
              className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-700 transition-colors"
              aria-label="Previous week"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <span className="text-sm font-semibold text-slate-800 min-w-24 text-center">
              April 2025
            </span>
            <button
              onClick={() => setCurrentWeekOffset((prev) => prev + 1)}
              className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-700 transition-colors"
              aria-label="Next week"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>

          {/* Center: View Switcher (Day | Week | Month | Year) */}
          <div className="flex items-center rounded-xl bg-slate-100/80 p-1 self-start sm:self-center">
            {(['Day', 'Week', 'Month', 'Year'] as const).map((mode) => (
              <button
                key={mode}
                onClick={() => setViewMode(mode)}
                className={cn(
                  'rounded-lg px-4 py-1.5 text-xs font-semibold transition-all',
                  viewMode === mode
                    ? 'bg-emerald-500 text-white shadow-sm'
                    : 'text-slate-500 hover:text-slate-900'
                )}
              >
                {mode}
              </button>
            ))}
          </div>

          {/* Right: Timezone Selector */}
          <div className="relative self-end sm:self-center">
            <button
              onClick={() => setIsTimezoneOpen(!isTimezoneOpen)}
              className="flex items-center gap-1.5 text-xs font-medium text-slate-500 hover:text-slate-800 transition-colors"
            >
              <span>{timezone}</span>
              <ChevronDown className="h-3.5 w-3.5 text-slate-400" />
            </button>

            {isTimezoneOpen && (
              <div className="absolute right-0 mt-2 w-52 rounded-xl border border-slate-100 bg-white p-1.5 shadow-lg z-20">
                {[
                  'Kyiv 16:24 (GMT+2)',
                  'London 14:24 (GMT+0)',
                  'New York 10:24 (GMT-4)',
                  'Tokyo 23:24 (GMT+9)',
                ].map((tz) => (
                  <button
                    key={tz}
                    onClick={() => {
                      setTimezone(tz);
                      setIsTimezoneOpen(false);
                    }}
                    className="flex w-full items-center rounded-lg px-3 py-1.5 text-xs text-slate-700 hover:bg-slate-50 transition-colors"
                  >
                    {tz}
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Timetable Grid */}
        <div className="mt-4 overflow-x-auto">
          <div className="min-w-[850px]">
            {/* Header Columns: Sun to Sat */}
            <div className="grid grid-cols-8 border-b border-slate-100 pb-3 text-center">
              <div className="text-xs font-medium text-slate-400" />
              {days.map((day) => (
                <div key={day.dayName} className="flex items-center justify-center gap-1.5">
                  <span
                    className={cn(
                      'text-sm font-bold',
                      day.isToday ? 'text-emerald-500 font-extrabold' : 'text-slate-800'
                    )}
                  >
                    {day.dayNumber}
                  </span>
                  <span
                    className={cn(
                      'text-xs font-medium',
                      day.isToday ? 'text-emerald-500 font-semibold' : 'text-slate-400'
                    )}
                  >
                    {day.dayName}
                  </span>
                </div>
              ))}
            </div>

            {/* Time Slot Rows with Event Blocks */}
            <div className="divide-y divide-slate-100/70">
              {timeSlots.map((time) => {
                const hour = parseInt(time.split(':')[0], 10);

                return (
                  <div key={time} className="grid grid-cols-8 items-center min-h-[50px]">
                    {/* Time Column */}
                    <div className="pr-3 text-right text-[11px] font-medium text-slate-400">
                      {time}
                    </div>

                    {/* Day Columns */}
                    {days.map((day) => {
                      // Find event starting at this day & hour
                      const event = events.find(
                        (e) => e.dayOfWeek === day.dayIndex && e.startHour === hour
                      );

                      return (
                        <div
                          key={day.dayName}
                          className="relative h-full border-l border-slate-100/80 p-1 flex items-center justify-center"
                        >
                          {event && (
                            <button
                              onClick={() => onSelectEvent(event)}
                              className={cn(
                                'w-full py-1.5 px-2 rounded-lg text-left text-[11px] font-bold tracking-tight shadow-sm transition-all hover:scale-[1.02] hover:shadow-md cursor-pointer truncate',
                                getEventBadgeStyles(event.colorTheme)
                              )}
                              title={`${event.title}, ${event.lessonTag} - ${event.room}`}
                            >
                              {event.title}, {event.lessonTag}
                            </button>
                          )}
                        </div>
                      );
                    })}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
