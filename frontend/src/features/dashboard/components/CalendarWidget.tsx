'use client';

import { useState } from 'react';
import Link from 'next/link';
import { ChevronLeft, ChevronRight, X } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { cn } from '@/lib/utils';

const fullMonthFormatter = new Intl.DateTimeFormat('en-US', { month: 'long', year: 'numeric' });
const selectedDayFormatter = new Intl.DateTimeFormat('en-US', {
  weekday: 'short',
  month: 'short',
  day: 'numeric',
});
const weekdayLabels = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];

export interface CalendarDayEvent {
  id: string;
  title: string;
  href?: string;
  badge?: string;
}

export function CalendarWidget({
  activityLevels,
  visibleMonth,
  onMonthChange,
  selectedDateKey: controlledSelectedKey,
  onSelectDate,
  eventsByDay,
}: {
  activityLevels: Map<string, number>;
  visibleMonth: Date;
  onMonthChange: (nextMonth: Date) => void;
  selectedDateKey?: string | null;
  onSelectDate?: (dateKey: string | null, date: Date | null) => void;
  eventsByDay?: Map<string, CalendarDayEvent[]>;
}) {
  const [internalSelectedKey, setInternalSelectedKey] = useState<string | null>(null);
  const selectedKey =
    controlledSelectedKey !== undefined ? controlledSelectedKey : internalSelectedKey;

  const year = visibleMonth.getFullYear();
  const month = visibleMonth.getMonth();
  const firstDay = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const previousMonthDays = new Date(year, month, 0).getDate();
  const cells = Array.from({ length: 42 }, (_, index) => {
    const dayOffset = index - firstDay + 1;

    if (dayOffset < 1) {
      return {
        day: previousMonthDays + dayOffset,
        inMonth: false,
        date: new Date(year, month - 1, previousMonthDays + dayOffset),
      };
    }

    if (dayOffset > daysInMonth) {
      return {
        day: dayOffset - daysInMonth,
        inMonth: false,
        date: new Date(year, month + 1, dayOffset - daysInMonth),
      };
    }

    return {
      day: dayOffset,
      inMonth: true,
      date: new Date(year, month, dayOffset),
    };
  });

  const totals = cells.reduce(
    (acc, cell) => {
      if (!cell.inMonth) return acc;
      const key = `${cell.date.getFullYear()}-${cell.date.getMonth()}-${cell.date.getDate()}`;
      const count = activityLevels.get(key) ?? 0;

      if (count >= 3) acc.high += 1;
      else if (count === 2) acc.medium += 1;
      else if (count === 1) acc.low += 1;
      else acc.quiet += 1;

      return acc;
    },
    { high: 0, medium: 0, low: 0, quiet: 0 }
  );

  const selectedCell = selectedKey
    ? cells.find(
        (c) =>
          c.inMonth &&
          `${c.date.getFullYear()}-${c.date.getMonth()}-${c.date.getDate()}` === selectedKey
      ) ?? null
    : null;
  const selectedCount = selectedKey ? activityLevels.get(selectedKey) ?? 0 : 0;
  const selectedEvents = selectedKey ? eventsByDay?.get(selectedKey) ?? [] : [];

  const handleToggleDay = (key: string, date: Date) => {
    const nextKey = selectedKey === key ? null : key;
    if (controlledSelectedKey === undefined) {
      setInternalSelectedKey(nextKey);
    }
    onSelectDate?.(nextKey, nextKey ? date : null);
  };

  return (
    <Card>
      <CardContent className="p-5">
        <div className="flex items-center justify-between gap-3">
          <div>
            <p className="text-[13px] font-semibold text-muted-foreground">Activity Calendar</p>
            <h2 className="mt-1 text-[18px] font-bold text-foreground">
              {fullMonthFormatter.format(visibleMonth)}
            </h2>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => onMonthChange(new Date(year, month - 1, 1))}
              className="flex h-8 w-8 items-center justify-center rounded-lg border border-border bg-secondary text-muted-foreground transition-colors hover:bg-accent/70 hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
              aria-label="Previous month"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => onMonthChange(new Date(year, month + 1, 1))}
              className="flex h-8 w-8 items-center justify-center rounded-lg border border-border bg-secondary text-muted-foreground transition-colors hover:bg-accent/70 hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
              aria-label="Next month"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </div>

        <div className="mt-5 grid grid-cols-7 gap-1 text-center">
          {weekdayLabels.map((label, index) => (
            <div key={`${label}-${index}`} className="py-1 text-[11px] font-bold text-muted-foreground">
              {label}
            </div>
          ))}
          {cells.map((cell, index) => {
            const key = `${cell.date.getFullYear()}-${cell.date.getMonth()}-${cell.date.getDate()}`;
            const count = activityLevels.get(key) ?? 0;
            const isSelected = cell.inMonth && selectedKey === key;
            const activityClass =
              count >= 3
                ? 'bg-[#E11D48] text-white'
                : count === 2
                  ? 'bg-[#FEF3C7] text-[#92400E] dark:bg-amber-500/20 dark:text-amber-300'
                  : count === 1
                    ? 'bg-[#DAF1DE] text-[#0F3D36] dark:bg-[#163832] dark:text-[#7FE0C7]'
                    : 'bg-secondary text-muted-foreground';

            if (!cell.inMonth) {
              return (
                <div
                  key={`${key}-${index}`}
                  className="flex aspect-square min-h-8 items-center justify-center rounded-lg text-[12px] font-bold bg-transparent text-muted-foreground/40"
                >
                  {cell.day}
                </div>
              );
            }

            return (
              <button
                key={`${key}-${index}`}
                type="button"
                aria-pressed={isSelected}
                aria-label={`${selectedDayFormatter.format(cell.date)}: ${count} issue${count === 1 ? '' : 's'}`}
                onClick={() => handleToggleDay(key, cell.date)}
                title={`${count} issue${count === 1 ? '' : 's'} on ${selectedDayFormatter.format(cell.date)}`}
                className={cn(
                  'flex aspect-square min-h-8 items-center justify-center rounded-lg text-[12px] font-bold transition-all cursor-pointer hover:ring-2 hover:ring-primary/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
                  activityClass,
                  isSelected && 'ring-2 ring-primary ring-offset-1 ring-offset-background'
                )}
              >
                {cell.day}
              </button>
            );
          })}
        </div>

        {selectedCell && (
          <div className="mt-4 rounded-lg border border-border bg-secondary/40 p-3 text-left">
            <div className="flex items-center justify-between gap-2">
              <p className="text-[12px] font-semibold text-foreground">
                {selectedDayFormatter.format(selectedCell.date)} · {selectedCount} report
                {selectedCount === 1 ? '' : 's'}
              </p>
              <button
                type="button"
                onClick={() => handleToggleDay(selectedKey!, selectedCell.date)}
                className="rounded p-0.5 text-muted-foreground hover:bg-accent hover:text-foreground"
                aria-label="Clear selected calendar day"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
            {selectedEvents.length > 0 ? (
              <ul className="mt-2 space-y-1.5">
                {selectedEvents.slice(0, 4).map((ev) => (
                  <li key={ev.id} className="flex items-center justify-between gap-2 text-[11.5px]">
                    {ev.href ? (
                      <Link href={ev.href} className="truncate font-medium text-primary hover:underline">
                        {ev.title}
                      </Link>
                    ) : (
                      <span className="truncate text-foreground">{ev.title}</span>
                    )}
                    {ev.badge && (
                      <span className="shrink-0 rounded bg-card px-1.5 py-0.5 text-[10px] font-medium text-muted-foreground">
                        {ev.badge}
                      </span>
                    )}
                  </li>
                ))}
              </ul>
            ) : (
              <p className="mt-1 text-[11.5px] text-muted-foreground">
                {selectedCount > 0
                  ? `${selectedCount} campus ticket${selectedCount === 1 ? '' : 's'} recorded on this day.`
                  : 'No reports logged on this date.'}
              </p>
            )}
          </div>
        )}

        <div className="mt-5 grid grid-cols-4 gap-2 border-t border-border pt-4">
          {[
            { label: 'High', value: totals.high, color: 'bg-[#E11D48]' },
            { label: 'Medium', value: totals.medium, color: 'bg-[#F59E0B]' },
            { label: 'Low', value: totals.low, color: 'bg-[#0F6B5B] dark:bg-[#1CA88A]' },
            { label: 'Quiet', value: totals.quiet, color: 'bg-muted-foreground' },
          ].map((item) => (
            <div key={item.label} className="min-w-0 text-center">
              <div className={`mx-auto mb-1 h-2.5 w-2.5 rounded-full ${item.color}`} />
              <p className="text-[13px] font-bold text-foreground">{item.value}</p>
              <p className="truncate text-[10px] font-semibold text-muted-foreground">{item.label}</p>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}
