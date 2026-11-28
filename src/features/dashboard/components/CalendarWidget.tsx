import { ChevronLeft, ChevronRight } from 'lucide-react';
import { Card , CardContent} from '@/components/ui/card';

const fullMonthFormatter = new Intl.DateTimeFormat('en-US', { month: 'long', year: 'numeric' });
const weekdayLabels = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];

export function CalendarWidget({
  activityLevels,
  visibleMonth,
  onMonthChange,
}: {
  activityLevels: Map<string, number>;
  visibleMonth: Date;
  onMonthChange: (nextMonth: Date) => void;
}) {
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

  return (
    <Card>
      <CardContent className="p-5">
      <div className="flex items-center justify-between gap-3">
        <div>
          <p className="text-[13px] font-semibold text-muted-foreground">Activity Calendar</p>
          <h2 className="mt-1 text-[18px] font-bold text-foreground">{fullMonthFormatter.format(visibleMonth)}</h2>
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
          const activityClass =
            count >= 3
              ? 'bg-[#E11D48] text-white'
              : count === 2
                ? 'bg-[#FEF3C7] text-[#92400E] dark:bg-amber-500/20 dark:text-amber-300'
                : count === 1
                  ? 'bg-[#DAF1DE] text-[#0F3D36] dark:bg-[#163832] dark:text-[#7FE0C7]'
                  : 'bg-secondary text-muted-foreground';

          return (
            <div
              key={`${key}-${index}`}
              className={`flex aspect-square min-h-8 items-center justify-center rounded-lg text-[12px] font-bold ${
                cell.inMonth ? activityClass : 'bg-transparent text-muted-foreground/40'
              }`}
              title={cell.inMonth ? `${count} issue${count === 1 ? '' : 's'} reported` : undefined}
            >
              {cell.day}
            </div>
          );
        })}
      </div>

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
