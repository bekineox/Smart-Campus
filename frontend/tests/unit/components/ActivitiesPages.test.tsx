import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { ActivitiesPage } from '@/features/landing/ActivitiesPage';
import { EventDetailsPage } from '@/features/landing/EventDetailsPage';
import { PastActivitiesPage } from '@/features/landing/PastActivitiesPage';

beforeAll(() => {
  if (typeof globalThis.IntersectionObserver === 'undefined') {
    globalThis.IntersectionObserver = class IntersectionObserver {
      readonly root = null;
      readonly rootMargin = '';
      readonly thresholds = [];
      observe() {}
      unobserve() {}
      disconnect() {}
      takeRecords() {
        return [];
      }
    } as unknown as typeof IntersectionObserver;
  }
});

describe('ActivitiesPage (/activities)', () => {
  beforeEach(() => {
    window.history.replaceState(null, '', '/');
  });

  it('renders hero, featured festival, filters, calendar, participation tracks, and past preview', () => {
    render(<ActivitiesPage />);

    expect(
      screen.getByRole('heading', { name: /Make every moment count\./i })
    ).toBeInTheDocument();
    expect(screen.getByRole('navigation', { name: 'Breadcrumb' })).toBeInTheDocument();

    expect(
      screen.getByRole('heading', { name: /Nech Sar Student Culture & Ideas Festival/i })
    ).toBeInTheDocument();
    expect(
      screen.getByRole('heading', { name: /Find something happening\./i })
    ).toBeInTheDocument();
    expect(
      screen.getByRole('heading', { name: /Plan your campus experience\./i })
    ).toBeInTheDocument();
    expect(
      screen.getByRole('heading', { name: /Don't just watch\. Be part of it\./i })
    ).toBeInTheDocument();
    expect(
      screen.getByRole('heading', { name: /Past activities & highlights\./i })
    ).toBeInTheDocument();
    expect(
      screen.getByRole('heading', { name: /Your next university experience starts here\./i })
    ).toBeInTheDocument();
  });

  it('filters activities by category, search query, and timeframe and supports calendar interactions', () => {
    render(<ActivitiesPage />);

    // Filter by Workshops & Seminars
    fireEvent.click(screen.getByRole('button', { name: 'Workshops & Seminars' }));
    expect(screen.getByText('Showing 1 activity')).toBeInTheDocument();
    expect(
      screen.getByRole('heading', { name: /Civic Design & Prototyping Workshop/i })
    ).toBeInTheDocument();

    // Search miss shows empty state + reset
    const searchInput = screen.getByLabelText(/Search by event name/i);
    fireEvent.change(searchInput, { target: { value: 'nonexistent-xyz' } });
    expect(screen.getByText(/No activities match your current filters\./i)).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Show All Activities/i }));
    expect(
      screen.getByRole('heading', { name: /Outdoor Acoustic & Poetry Night/i })
    ).toBeInTheDocument();

    // Calendar month stepping & List View toggle
    expect(screen.getByRole('heading', { name: 'December 2026' })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Next month' }));
    expect(screen.getByRole('heading', { name: 'January 2027' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'January 9, 2027' })).toBeInTheDocument();
    expect(
      screen.getAllByText(/Inter-College Athletics & Football Cup/i).length
    ).toBeGreaterThanOrEqual(2);

    fireEvent.click(screen.getByRole('button', { name: 'List View' }));
    expect(screen.getByRole('button', { name: 'List View' })).toHaveAttribute(
      'aria-pressed',
      'true'
    );
  });
});

describe('EventDetailsPage (/activities/[slug])', () => {
  it('renders event overview, timeline, campus directions toggle, surfaces backend errors, and submits registration form', async () => {
    let shouldFail = true;
    const mockFetch = vi.fn((url: string, init?: RequestInit) => {
      if (url.includes('/api/public/union-intake') && init?.method === 'POST') {
        if (shouldFail) {
          return Promise.resolve(
            new Response(JSON.stringify({ message: 'Event registration is full.' }), {
              status: 400,
              headers: { 'Content-Type': 'application/json' },
            })
          );
        }
        return Promise.resolve(
          new Response(
            JSON.stringify({
              id: 'areg-1',
              activityTitle: 'Nech Sar Student Culture & Ideas Festival',
              status: 'REGISTERED',
              alreadyRegistered: false,
            }),
            { status: 201, headers: { 'Content-Type': 'application/json' } }
          )
        );
      }
      return Promise.resolve(
        new Response(JSON.stringify({ hasLiveData: false }), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        })
      );
    });
    vi.stubGlobal('fetch', mockFetch);

    try {
      render(<EventDetailsPage slug="nech-sar-culture-ideas-festival" />);

      expect(
        screen.getByRole('heading', { name: /Nech Sar Student Culture & Ideas Festival/i })
      ).toBeInTheDocument();
      expect(screen.getByRole('heading', { name: /Session Timeline/i })).toBeInTheDocument();
      expect(screen.getByRole('heading', { name: /Reserve your seat/i })).toBeInTheDocument();

      // Directions toggle
      fireEvent.click(screen.getByRole('button', { name: /Get Campus Directions/i }));
      expect(screen.getByText(/Shuttle drop-offs from Chamo/i)).toBeInTheDocument();

      // Fill registration form and verify failure does NOT show optimistic confirmation
      fireEvent.change(screen.getByLabelText(/Full Name/i), {
        target: { value: 'Abebe Bikila' },
      });
      fireEvent.change(screen.getByLabelText(/AMU Student ID/i), {
        target: { value: 'amu/0421/16' },
      });
      fireEvent.change(screen.getByLabelText(/^Campus$/i), {
        target: { value: 'Chamo Campus' },
      });
      fireEvent.click(screen.getByRole('button', { name: /Confirm Registration/i }));

      await waitFor(() => {
        expect(screen.getByRole('alert')).toHaveTextContent('Event registration is full.');
      });
      expect(
        screen.queryByText(/Registration confirmed for Abebe Bikila/i)
      ).not.toBeInTheDocument();

      // Retry succeeds and shows confirmation
      shouldFail = false;
      fireEvent.click(screen.getByRole('button', { name: /Confirm Registration/i }));

      await waitFor(() => {
        expect(
          screen.getByText(/Registration confirmed for Abebe Bikila \(AMU\/0421\/16 · Chamo Campus\)/i)
        ).toBeInTheDocument();
      });
    } finally {
      vi.unstubAllGlobals();
    }
  });
});

describe('PastActivitiesPage (/activities/past)', () => {
  it('filters past archive cards and opens and closes photo highlight lightbox', () => {
    render(<PastActivitiesPage />);

    expect(
      screen.getByRole('heading', { name: /Moments worth remembering\./i })
    ).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: /Archive of campus life/i })).toBeInTheDocument();

    // Filter by year 2025
    fireEvent.change(screen.getByLabelText(/Filter archive by year/i), {
      target: { value: '2025' },
    });
    expect(screen.getByText('Showing 2 past activities')).toBeInTheDocument();
    expect(
      screen.getByRole('heading', { name: /Inter-Campus Athletics & Basketball Finals/i })
    ).toBeInTheDocument();

    // Reset and open lightbox
    fireEvent.click(screen.getByRole('button', { name: /Reset filters/i }));
    fireEvent.click(
      screen.getByRole('button', {
        name: /Evening symposium at the Main Campus Amphitheater\./i,
      })
    );

    const dialog = screen.getByRole('dialog', { name: /Photo highlight viewer/i });
    expect(dialog).toBeInTheDocument();
    expect(screen.getByText('Photo 1 of 4')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Next photo' }));
    expect(screen.getByText('Photo 2 of 4')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Close image viewer/i }));
    expect(
      screen.queryByRole('dialog', { name: /Photo highlight viewer/i })
    ).not.toBeInTheDocument();
  });
});
