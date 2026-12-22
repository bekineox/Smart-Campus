import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { ServiceReportIssuePage } from '@/features/landing/ServiceReportIssuePage';
import { ServiceTrackConcernsPage } from '@/features/landing/ServiceTrackConcernsPage';
import { ServiceScholarshipsPage } from '@/features/landing/ServiceScholarshipsPage';

let failEndorsementPost = false;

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
    vi.fn((input: RequestInfo | URL, init?: RequestInit) => {
      const url = typeof input === 'string' ? input : input.toString();
      if (url.includes('/api/public/union-intake') && init?.method === 'POST') {
        if (failEndorsementPost) {
          return Promise.resolve(
            new Response(
              JSON.stringify({ message: 'Endorsement window closed for this cycle.' }),
              { status: 400, headers: { 'Content-Type': 'application/json' } }
            )
          );
        }
        return Promise.resolve(
          new Response(
            JSON.stringify({
              id: 'end-1',
              opportunityTitle: 'AMU Merit Scholarship',
              status: 'PENDING',
              alreadyRequested: false,
            }),
            { status: 201, headers: { 'Content-Type': 'application/json' } }
          )
        );
      }

      return Promise.resolve(
        new Response(
          JSON.stringify({
            hasLiveData: true,
            stats: { openCount: 9, resolvedCount: 54, teamsCount: 6, avgResponseLabel: '15m' },
            categories: [],
            issues: [],
            advisories: [],
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } }
        )
      );
    })
  );
});

describe('Student Services Pages', () => {
  beforeEach(() => {
    window.history.replaceState(null, '', '/');
    localStorage.clear();
  });

  it('renders Report a Campus Issue triage guide, switches category routing, and marks dropdown active', async () => {
    render(<ServiceReportIssuePage />);

    expect(
      screen.getByRole('heading', { name: /Speak up when campus systems fall short\./i })
    ).toBeInTheDocument();

    const powerTab = screen.getByRole('tab', { name: /Electrical & Lighting/i });
    fireEvent.click(powerTab);
    expect(powerTab).toHaveAttribute('aria-selected', 'true');
    expect(
      screen.getByRole('heading', { name: /Campus Electrical Engineering Unit/i })
    ).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Continue to Official Issue Form/i })).toHaveAttribute(
      'href',
      '/student/report-issue?category=POWER'
    );

    const servicesTrigger = screen.getByRole('button', { name: /Student Services/i });
    fireEvent.click(servicesTrigger);
    expect(screen.getAllByRole('menuitem')).toHaveLength(3);

    await waitFor(() => {
      expect(screen.getByText('Live feed')).toBeInTheDocument();
    });
  });

  it('renders Track Reported Concerns with live metrics, status filtering, and timeline inspector', async () => {
    render(<ServiceTrackConcernsPage />);

    await waitFor(() => {
      expect(screen.getByText('54')).toBeInTheDocument();
    });

    expect(
      screen.getByRole('heading', { name: /Transparent follow-through on every concern\./i })
    ).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Resolved' }));
    expect(screen.getByText('Showing 2 concerns')).toBeInTheDocument();

    const searchInput = screen.getByLabelText(/Search concerns by keyword/i);
    fireEvent.change(searchInput, { target: { value: 'Library' } });
    expect(screen.getByText('Showing 1 concern')).toBeInTheDocument();
    expect(
      screen.getAllByRole('heading', {
        name: /Main Library Quiet Wing Evening Reading Lamp Replacement/i,
      })
    ).toHaveLength(2);
    expect(screen.getByText(/Case Inspector · AMU-CARE-402/i)).toBeInTheDocument();
  });

  it('renders Scholarships & Internships directory, bookmarks items, surfaces endorsement errors, and persists request', async () => {
    failEndorsementPost = true;
    render(<ServiceScholarshipsPage />);

    expect(
      screen.getByRole('heading', { name: /Fund your studies\. Launch your career\./i })
    ).toBeInTheDocument();

    // Filter to Scholarships
    fireEvent.click(screen.getByRole('button', { name: 'Scholarships' }));
    expect(screen.getByText('Showing 2 opportunities')).toBeInTheDocument();

    // Bookmark toggle
    const saveButtons = screen.getAllByRole('button', { name: /Save /i });
    fireEvent.click(saveButtons[0]);
    expect(screen.getByRole('button', { name: /Saved \(1\)/i })).toBeInTheDocument();

    // Open Requirements & Endorsement Modal
    const detailButtons = screen.getAllByRole('button', { name: /View Requirements & Apply Guide/i });
    fireEvent.click(detailButtons[0]);
    expect(screen.getByRole('dialog')).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText(/Your Full Name/i), {
      target: { value: 'Selamawit Tadesse' },
    });
    fireEvent.change(screen.getByLabelText(/AMU Student ID/i), {
      target: { value: 'amu/2219/16' },
    });
    fireEvent.click(screen.getByRole('button', { name: /Submit Endorsement Request/i }));

    await waitFor(() => {
      expect(screen.getByRole('alert')).toHaveTextContent(
        'Endorsement window closed for this cycle.'
      );
    });
    expect(
      screen.queryByText(/Endorsement request queued for Selamawit Tadesse/i)
    ).not.toBeInTheDocument();

    failEndorsementPost = false;
    fireEvent.click(screen.getByRole('button', { name: /Submit Endorsement Request/i }));

    await waitFor(() => {
      expect(
        screen.getByText(/Endorsement request queued for Selamawit Tadesse \(AMU\/2219\/16\)/i)
      ).toBeInTheDocument();
    });
  });
});
