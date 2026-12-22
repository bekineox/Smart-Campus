import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { LandingPage } from '@/features/landing/LandingPage';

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

describe('LandingPage (AMU Student Union Editorial Design)', () => {
  it('renders header navigation, hero display headline, and all editorial sections', () => {
    render(<LandingPage />);

    // Brand & Hero
    expect(screen.getAllByText('AMU Student Union').length).toBeGreaterThanOrEqual(1);
    expect(
      screen.getByRole('heading', { name: /Where voices\s*become a force\./i })
    ).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Discover the Union/i })).toHaveAttribute(
      'href',
      '#about'
    );
    expect(screen.getByRole('link', { name: /Explore Our Community/i })).toHaveAttribute(
      'href',
      '#community'
    );

    // Core Sections
    expect(
      screen.getByRole('heading', { name: /A union built around students\./i })
    ).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: /Find your people\./i })).toBeInTheDocument();
    expect(
      screen.getByRole('heading', { name: /Your voice deserves to be heard\./i })
    ).toBeInTheDocument();
    expect(
      screen.getByRole('heading', { name: /Life beyond the classroom\./i })
    ).toBeInTheDocument();
    expect(
      screen.getByRole('heading', { name: /What's happening around us\./i })
    ).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: /Make your next move\./i })).toBeInTheDocument();
    expect(
      screen.getByRole('heading', { name: /The university is ours to shape\./i })
    ).toBeInTheDocument();
  });

  it('supports interactive Mission/Vision tabs, header search, and dropdown menus', () => {
    render(<LandingPage />);

    // Mission / Vision toggle
    const missionBtn = screen.getByRole('button', { name: 'Our Mission' });
    fireEvent.click(missionBtn);
    expect(missionBtn).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByText(/champion student academic freedom/i)).toBeInTheDocument();

    // Header search toggle & filter
    const searchToggle = screen.getByRole('button', { name: /Search portal/i });
    fireEvent.click(searchToggle);
    const searchInput = screen.getByLabelText(/Search clubs, events, or student services/i);
    fireEvent.change(searchInput, { target: { value: 'issue' } });
    expect(screen.getByRole('link', { name: /Report a Campus Issue/i })).toHaveAttribute(
      'href',
      '/services/report-issue'
    );

    // Community dropdown (click + hover)
    const communityBtn = screen.getByRole('button', { name: /^Community$/i });
    fireEvent.mouseEnter(communityBtn.parentElement!);
    expect(communityBtn).toHaveAttribute('aria-expanded', 'true');
    expect(screen.getByRole('menuitem', { name: /Clubs & Organizations/i })).toBeInTheDocument();
    expect(screen.getByRole('menuitem', { name: /Academic & Innovation/i })).toBeInTheDocument();

    // Switching hover to Student Services swaps the open dropdown
    const servicesBtn = screen.getByRole('button', { name: /^Student Services$/i });
    fireEvent.mouseEnter(servicesBtn.parentElement!);
    expect(servicesBtn).toHaveAttribute('aria-expanded', 'true');
    expect(screen.getByRole('menuitem', { name: /Report a Campus Issue/i })).toBeInTheDocument();
    expect(screen.getByRole('menuitem', { name: /Track Reported Concerns/i })).toBeInTheDocument();
    expect(screen.getByRole('menuitem', { name: /Scholarships & Internships/i })).toBeInTheDocument();
  });

  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it('supports interactive Club Directory drawer and persisted Event registration modal', async () => {
    const mockFetch = vi.fn((input: RequestInfo | URL, init?: RequestInit) => {
      const url = typeof input === 'string' ? input : input.toString();
      if (url.includes('/api/public/union-intake') && init?.method === 'POST') {
        const body = JSON.parse(String(init.body ?? '{}')) as { activityTitle?: string };
        return Promise.resolve(
          new Response(
            JSON.stringify({
              id: 'areg-1',
              activityTitle: body.activityTitle ?? 'Campus Event',
              status: 'REGISTERED',
              alreadyRegistered: false,
            }),
            { status: 201, headers: { 'Content-Type': 'application/json' } }
          )
        );
      }
      return Promise.resolve(
        new Response(JSON.stringify({ hasLiveData: false, advisories: [] }), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        })
      );
    });
    vi.stubGlobal('fetch', mockFetch);

    render(<LandingPage />);

    // Open Club Directory
    fireEvent.click(screen.getByRole('button', { name: /Explore All Communities/i }));
    expect(screen.getByText('All Active Communities')).toBeInTheDocument();

    // Filter by Technology
    fireEvent.click(screen.getByRole('button', { name: 'Technology' }));
    expect(screen.getByText('ACM & Builders Collective')).toBeInTheDocument();

    // Request to join club
    const joinButtons = screen.getAllByRole('button', { name: /Request to Join/i });
    fireEvent.click(joinButtons[0]);
    expect(screen.getByRole('button', { name: /Interest Saved/i })).toBeInTheDocument();

    // Featured Festival modal -> persists via POST /api/public/union-intake
    const festivalBtn = screen.getByRole('button', { name: /Register for Festival/i });
    fireEvent.click(festivalBtn);
    expect(screen.getByRole('dialog')).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText(/Full Name/i), {
      target: { value: 'Abebe Bikila' },
    });
    fireEvent.change(screen.getByLabelText(/AMU Student ID/i), {
      target: { value: 'nsr/0421/16' },
    });
    fireEvent.click(screen.getByRole('button', { name: /Confirm Registration/i }));

    await waitFor(() => {
      expect(
        screen.getByText(/Registration confirmed for Abebe Bikila \(NSR\/0421\/16 · Main Campus\)\./i)
      ).toBeInTheDocument();
    });

    expect(mockFetch).toHaveBeenCalledWith(
      '/api/public/union-intake',
      expect.objectContaining({
        method: 'POST',
        body: JSON.stringify({
          kind: 'activity-registration',
          activitySlugOrId: 'nech-sar-culture-ideas-festival',
          activityTitle: 'Nech Sar Student Culture & Ideas Festival',
          studentName: 'Abebe Bikila',
          studentIdCode: 'NSR/0421/16',
          campus: 'Main Campus',
        }),
      })
    );

    fireEvent.click(screen.getByRole('button', { name: /^Done$/i }));
    const registeredFestivalBtn = screen.getByRole('button', { name: /Registered for Festival/i });
    expect(registeredFestivalBtn).toHaveAttribute('aria-pressed', 'true');

    // Upcoming Event card opens modal and persists registration
    const reserveBtn = screen.getByRole('button', { name: /Reserve Seat/i });
    fireEvent.click(reserveBtn);
    expect(screen.getByRole('dialog')).toBeInTheDocument();
    fireEvent.change(screen.getByLabelText(/Full Name/i), {
      target: { value: 'Hanna Tesfaye' },
    });
    fireEvent.change(screen.getByLabelText(/AMU Student ID/i), {
      target: { value: 'nsr/2045/16' },
    });
    fireEvent.click(screen.getByRole('button', { name: /Confirm Registration/i }));

    await waitFor(() => {
      expect(
        screen.getByText(/Registration confirmed for Hanna Tesfaye \(NSR\/2045\/16 · Main Campus\)\./i)
      ).toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole('button', { name: /^Done$/i }));
    expect(screen.getByRole('button', { name: /Seat Reserved/i })).toHaveAttribute(
      'aria-pressed',
      'true'
    );
  });

  it('links Report an Issue actions to Campus Care intake or pre-triage', () => {
    render(<LandingPage />);

    const reportLinks = screen.getAllByRole('link', { name: /Report an Issue/i });
    expect(reportLinks.length).toBeGreaterThanOrEqual(2);
    expect(reportLinks[0]).toHaveAttribute('href', '/student/report-issue');
    expect(reportLinks[reportLinks.length - 1]).toHaveAttribute('href', '/services/report-issue');
  });
});
