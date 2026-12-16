import React from 'react';
import { act, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { StudioWorkspaceNav } from '@/features/union-cms/components/StudioUiPrimitives';
import { useStudioAutoRefresh } from '@/features/union-cms/hooks/use-studio-auto-refresh';

vi.mock('next/navigation', () => ({
  usePathname: () => '/union-studio/news',
}));

function TestStudioHarness({
  onRefresh,
  pauseWhen = false,
  defaultIntervalMs = 15_000 as const,
}: {
  onRefresh: (source: 'auto' | 'manual') => Promise<void> | void;
  pauseWhen?: boolean;
  defaultIntervalMs?: 15_000 | 30_000 | 60_000;
}) {
  const autoRefresh = useStudioAutoRefresh({
    onRefresh,
    defaultIntervalMs,
    pauseWhen,
    initialSynced: true,
  });

  return <StudioWorkspaceNav autoRefresh={autoRefresh} />;
}

describe('Union Studio Auto-Refresher', () => {
  beforeEach(() => {
    window.localStorage.clear();
    vi.useFakeTimers();
    Object.defineProperty(document, 'visibilityState', {
      configurable: true,
      value: 'visible',
    });
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it('polls on the configured interval and supports manual refresh', async () => {
    const onRefresh = vi.fn().mockResolvedValue(undefined);

    render(<TestStudioHarness onRefresh={onRefresh} defaultIntervalMs={15_000} />);

    expect(screen.getByRole('button', { name: /Disable auto-refresh/i })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
    expect(screen.getByLabelText(/Auto-refresh interval/i)).toHaveValue('15000');

    await act(async () => {
      await vi.advanceTimersByTimeAsync(15_000);
    });
    expect(onRefresh).toHaveBeenCalledTimes(1);
    expect(onRefresh).toHaveBeenLastCalledWith('auto');

    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: /Refresh studio data/i }));
    });
    expect(onRefresh).toHaveBeenCalledTimes(2);
    expect(onRefresh).toHaveBeenLastCalledWith('manual');
  });

  it('stops polling when toggled off and persists preference to localStorage', async () => {
    const onRefresh = vi.fn().mockResolvedValue(undefined);

    render(<TestStudioHarness onRefresh={onRefresh} defaultIntervalMs={15_000} />);

    fireEvent.click(screen.getByRole('button', { name: /Disable auto-refresh/i }));

    expect(screen.getByRole('button', { name: /Enable auto-refresh/i })).toHaveAttribute(
      'aria-pressed',
      'false',
    );
    expect(screen.queryByLabelText(/Auto-refresh interval/i)).not.toBeInTheDocument();

    await act(async () => {
      await vi.advanceTimersByTimeAsync(30_000);
    });
    expect(onRefresh).not.toHaveBeenCalled();

    const stored = JSON.parse(
      window.localStorage.getItem('smart-campus:union-studio:auto-refresh') || '{}',
    );
    expect(stored.enabled).toBe(false);
  });

  it('pauses interval ticks while dirty/saving and skips ticks when tab is hidden', async () => {
    const onRefresh = vi.fn().mockResolvedValue(undefined);

    const { rerender } = render(
      <TestStudioHarness onRefresh={onRefresh} defaultIntervalMs={15_000} pauseWhen={true} />,
    );

    expect(screen.getByText('Paused')).toBeInTheDocument();

    await act(async () => {
      await vi.advanceTimersByTimeAsync(30_000);
    });
    expect(onRefresh).not.toHaveBeenCalled();

    rerender(
      <TestStudioHarness onRefresh={onRefresh} defaultIntervalMs={15_000} pauseWhen={false} />,
    );
    expect(screen.getByText('Auto')).toBeInTheDocument();

    Object.defineProperty(document, 'visibilityState', {
      configurable: true,
      value: 'hidden',
    });

    await act(async () => {
      await vi.advanceTimersByTimeAsync(15_000);
    });
    expect(onRefresh).not.toHaveBeenCalled();

    Object.defineProperty(document, 'visibilityState', {
      configurable: true,
      value: 'visible',
    });

    await act(async () => {
      document.dispatchEvent(new Event('visibilitychange'));
      await Promise.resolve();
    });

    expect(onRefresh).toHaveBeenCalledTimes(1);
  });

  it('updates cadence dynamically when interval selector changes', async () => {
    const onRefresh = vi.fn().mockResolvedValue(undefined);

    render(<TestStudioHarness onRefresh={onRefresh} defaultIntervalMs={30_000} />);

    fireEvent.change(screen.getByLabelText(/Auto-refresh interval/i), {
      target: { value: '60000' },
    });

    await act(async () => {
      await vi.advanceTimersByTimeAsync(30_000);
    });
    expect(onRefresh).not.toHaveBeenCalled();

    await act(async () => {
      await vi.advanceTimersByTimeAsync(30_000);
    });
    expect(onRefresh).toHaveBeenCalledTimes(1);
  });
});
