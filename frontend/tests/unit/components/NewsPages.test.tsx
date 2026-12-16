import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { NewsPage } from '@/features/landing/NewsPage';
import { NewsArticlePage } from '@/features/landing/NewsArticlePage';

const mockFetch = vi.fn();

beforeEach(() => {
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

  mockFetch.mockReset();
  mockFetch.mockImplementation((input: RequestInfo | URL, init?: RequestInit) => {
    const url = typeof input === 'string' ? input : input.toString();
    if (url.includes('/api/public/union-intake') && init?.method === 'POST') {
      const body = JSON.parse(String(init.body ?? '{}')) as { email?: string };
      return Promise.resolve(
        new Response(
          JSON.stringify({
            id: 'sub-1',
            email: body.email ?? 'dawit.kebede@amu.edu.et',
            status: 'SUBSCRIBED',
            alreadySubscribed: false,
            unsubscribeToken: 'tok-1234567890abcdef',
          }),
          { status: 201, headers: { 'Content-Type': 'application/json' } }
        )
      );
    }

    if (url.includes('/api/public/newsletter/unsubscribe') && init?.method === 'POST') {
      return Promise.resolve(
        new Response(
          JSON.stringify({
            email: 'dawit.kebede@amu.edu.et',
            status: 'UNSUBSCRIBED',
            alreadyUnsubscribed: false,
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } }
        )
      );
    }

    return Promise.resolve(
      new Response(
        JSON.stringify({
          hasLiveData: true,
          stats: { openCount: 4, resolvedCount: 19, teamsCount: 5, avgResponseLabel: '16m' },
          categories: [],
          issues: [],
          advisories: [],
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } }
      )
    );
  });

  vi.stubGlobal('fetch', mockFetch);
});

describe('NewsPage (/news)', () => {
  it('renders editorial hero, featured dispatch, official bulletins, and marks News nav active', async () => {
    render(<NewsPage />);

    expect(
      screen.getByRole('heading', { name: /The AMU Student Dispatch\./i })
    ).toBeInTheDocument();
    expect(screen.getByRole('navigation', { name: 'Breadcrumb' })).toBeInTheDocument();

    expect(
      screen.getAllByRole('heading', {
        name: /Extended 24-Hour Library Access Approved for Final Examination Weeks/i,
      }).length
    ).toBeGreaterThanOrEqual(2);
    expect(
      screen.getByRole('heading', { name: /Official Campus Bulletins/i })
    ).toBeInTheDocument();

    const newsNav = screen.getByRole('link', { name: /^News$/i });
    expect(newsNav).toHaveAttribute('aria-current', 'page');
    expect(newsNav).toHaveAttribute('href', '/news');

    await waitFor(() => {
      expect(screen.getByText('Live feed')).toBeInTheDocument();
    });
  });

  it('filters dispatches by category and search, resets empty state, and persists briefing subscription', async () => {
    render(<NewsPage />);

    fireEvent.click(screen.getByRole('button', { name: 'Research & Makerspace' }));
    expect(screen.getByText('Showing 1 dispatch')).toBeInTheDocument();
    expect(
      screen.getByRole('heading', {
        name: /Inside the AMU Makerspace: How Hydrology Students Built Low-Cost River Sensors/i,
      })
    ).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText(/Search news dispatches/i), {
      target: { value: 'missing-keyword-xyz' },
    });
    expect(screen.getByText(/No news dispatches match your filters\./i)).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Show All Dispatches/i }));
    expect(screen.getByText('Showing 6 dispatches')).toBeInTheDocument();

    // Rejects invalid email locally without calling backend
    fireEvent.change(screen.getByLabelText(/University email address/i), {
      target: { value: 'not-an-email' },
    });
    fireEvent.click(screen.getByRole('button', { name: /Subscribe/i }));
    expect(
      screen.getByRole('alert')
    ).toHaveTextContent(/Please enter a valid university or personal email address\./i);

    // Persists valid email via POST /api/public/union-intake and supports 1-click unsubscribe
    fireEvent.change(screen.getByLabelText(/University email address/i), {
      target: { value: 'Dawit.Kebede@amu.edu.et' },
    });
    fireEvent.click(screen.getByRole('button', { name: /Subscribe/i }));

    await waitFor(() => {
      expect(
        screen.getByText(/Subscribed dawit\.kebede@amu\.edu\.et to the weekly AMU Student Union Dispatch/i)
      ).toBeInTheDocument();
    });

    expect(mockFetch).toHaveBeenCalledWith(
      '/api/public/union-intake',
      expect.objectContaining({
        method: 'POST',
        body: JSON.stringify({
          kind: 'newsletter-subscribe',
          email: 'dawit.kebede@amu.edu.et',
          source: 'news-archive',
        }),
      })
    );

    fireEvent.click(screen.getByRole('button', { name: /^Unsubscribe$/i }));
    await waitFor(() => {
      expect(
        screen.getByText(/Unsubscribed dawit\.kebede@amu\.edu\.et from the weekly AMU Student Union Dispatch\./i)
      ).toBeInTheDocument();
    });

    expect(mockFetch).toHaveBeenCalledWith(
      '/api/public/newsletter/unsubscribe',
      expect.objectContaining({
        method: 'POST',
        body: JSON.stringify({ token: 'tok-1234567890abcdef' }),
      })
    );
  });
});

describe('NewsArticlePage (/news/[slug])', () => {
  it('renders article takeaways, body paragraphs, and related dispatches', () => {
    render(<NewsArticlePage slug="student-club-annual-grant-cycle" />);

    expect(
      screen.getByRole('heading', {
        name: /Call for Applications: Student Club Annual Grant Cycle/i,
      })
    ).toBeInTheDocument();
    expect(screen.getByText(/Key Highlights/i)).toBeInTheDocument();
    expect(
      screen.getByRole('link', { name: /Back to All News Dispatches/i })
    ).toHaveAttribute('href', '/news');
    expect(screen.getByRole('heading', { name: /More from The Dispatch/i })).toBeInTheDocument();
  });
});
