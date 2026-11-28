import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { CalendarWidget } from '@/features/dashboard/components/CalendarWidget';

describe('CalendarWidget', () => {
  it('allows clicking a day cell to toggle selection and view day events', () => {
    const visibleMonth = new Date(2026, 10, 1); // November 2026
    const key = '2026-10-15';
    const activityLevels = new Map<string, number>([[key, 2]]);
    const eventsByDay = new Map([
      [key, [{ id: 'iss-1', title: 'Flickering hallway lights', badge: 'IN_PROGRESS' }]],
    ]);
    const onSelectDate = vi.fn();

    render(
      <CalendarWidget
        activityLevels={activityLevels}
        visibleMonth={visibleMonth}
        onMonthChange={vi.fn()}
        onSelectDate={onSelectDate}
        eventsByDay={eventsByDay}
      />
    );

    const dayBtn = screen.getByRole('button', { name: /Nov 15.*2 issues/i });
    fireEvent.click(dayBtn);

    expect(onSelectDate).toHaveBeenCalledWith(key, expect.any(Date));
    expect(screen.getByText('Flickering hallway lights')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Clear selected calendar day/i }));
    expect(onSelectDate).toHaveBeenLastCalledWith(null, null);
    expect(screen.queryByText('Flickering hallway lights')).not.toBeInTheDocument();
  });
});
