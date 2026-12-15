import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeAll, describe, expect, it, vi } from 'vitest';
import { NewsPage } from '@/features/landing/NewsPage';
import { NewsArticlePage } from '@/features/landing/NewsArticlePage';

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

  vi.stubGlobal(
    'fetch',
    vi.fn(() =>
      Promise.resolve(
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
      )
    )
  );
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

  it('filters dispatches by category and search, resets empty state, and handles briefing subscription', () => {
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

    fireEvent.change(screen.getByLabelText(/University email address/i), {
      target: { value: 'dawit.kebede@amu.edu.et' },
    });
    fireEvent.click(screen.getByRole('button', { name: /Subscribe/i }));
    expect(
      screen.getByText(/Subscribed dawit\.kebede@amu\.edu\.et to the weekly AMU Student Union Dispatch/i)
    ).toBeInTheDocument();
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
