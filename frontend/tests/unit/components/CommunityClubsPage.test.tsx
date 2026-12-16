import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeAll, describe, expect, it, vi } from 'vitest';
import { CommunityClubsPage } from '@/features/landing/CommunityClubsPage';
import { RegisterClubModal } from '@/features/landing/components/ClubsModals';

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

describe('CommunityClubsPage (AMU Student Union Clubs & Organizations)', () => {
  it('renders hero, breadcrumb, directory, featured orgs, and membership steps without online club charter registration', () => {
    render(<CommunityClubsPage />);

    expect(
      screen.getByRole('heading', { name: /Find your people\.\s*Build your community\./i })
    ).toBeInTheDocument();
    expect(screen.getByRole('navigation', { name: 'Breadcrumb' })).toBeInTheDocument();

    expect(
      screen.getByRole('heading', { name: /Explore student communities\./i })
    ).toBeInTheDocument();
    expect(screen.getByText('Showing 6 organizations')).toBeInTheDocument();

    expect(screen.getByText('AMU Engineering & Innovation Society')).toBeInTheDocument();
    expect(screen.getByText('AMU Debate & Civic Forum')).toBeInTheDocument();
    expect(screen.getByText('Nech Sar Environmental & Volunteer Network')).toBeInTheDocument();

    expect(
      screen.getByRole('heading', { name: /Your next community starts here\./i })
    ).toBeInTheDocument();
    expect(
      screen.queryByRole('heading', { name: /Have an idea for a new community\?/i })
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: /Register a Club/i })
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: /Register Your Organization/i })
    ).not.toBeInTheDocument();
  });

  it('filters clubs by category pill, department, status, search, and resets empty state', () => {
    render(<CommunityClubsPage />);

    // Category pill filter
    fireEvent.click(screen.getByRole('button', { name: 'Technology Clubs' }));
    expect(screen.getByText('Showing 1 organization')).toBeInTheDocument();
    expect(screen.getByText('AMU Engineering & Innovation Society')).toBeInTheDocument();

    // Reset pill
    fireEvent.click(screen.getByRole('button', { name: 'All Organizations' }));
    expect(screen.getByText('Showing 6 organizations')).toBeInTheDocument();

    // Status select filter
    fireEvent.change(screen.getByLabelText(/Filter by membership status/i), {
      target: { value: 'selective' },
    });
    expect(screen.getByText('AMU Athletics & Football Collective')).toBeInTheDocument();
    expect(screen.getByText('Showing 1 organization')).toBeInTheDocument();

    // Search producing empty state + reset
    fireEvent.change(screen.getByLabelText(/Search clubs by name/i), {
      target: { value: 'nonexistent-club-xyz' },
    });
    expect(
      screen.getByText('No student organizations match your current filters.')
    ).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Reset Filters/i }));
    expect(screen.getByText('Showing 6 organizations')).toBeInTheDocument();
  });

  it('opens OrganizationProfileModal and submits membership registration form', async () => {
    let submittedPayload: Record<string, unknown> | null = null;
    vi.stubGlobal(
      'fetch',
      vi.fn((url: string, init?: RequestInit) => {
        if (url.includes('/api/public/union-intake') && init?.method === 'POST') {
          submittedPayload = JSON.parse(String(init.body)) as Record<string, unknown>;
          return Promise.resolve(
            new Response(
              JSON.stringify({ id: 'reg-1', clubName: submittedPayload.clubName, status: 'PENDING' }),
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
      })
    );

    try {
      render(<CommunityClubsPage />);

      const viewButtons = screen.getAllByRole('button', { name: /View Organization/i });
      fireEvent.click(viewButtons[0]);

      expect(screen.getByRole('dialog')).toBeInTheDocument();
      expect(screen.getByText('Bereket Solomon · Main Campus Lab B2')).toBeInTheDocument();

      fireEvent.change(screen.getByLabelText(/Full Name/i), {
        target: { value: 'Hanna Tesfaye' },
      });
      fireEvent.change(screen.getByLabelText(/AMU Student ID/i), {
        target: { value: 'nsr/2045/16' },
      });
      fireEvent.change(screen.getByLabelText(/Department \/ Campus/i), {
        target: { value: 'Software Engineering · Main Campus' },
      });
      fireEvent.change(screen.getByLabelText(/Year Level/i), {
        target: { value: '3rd Year' },
      });

      fireEvent.click(screen.getByRole('button', { name: /Join Organization/i }));

      await waitFor(() => {
        expect(
          screen.getByText('Membership request recorded for coordinator review.')
        ).toBeInTheDocument();
      });

      expect(submittedPayload).toMatchObject({
        kind: 'club-registration',
        clubIdOrSlug: 'eng-innovation',
        studentName: 'Hanna Tesfaye',
        studentIdCode: 'NSR/2045/16',
        department: 'Software Engineering · Main Campus',
        yearLevel: '3rd Year',
      });
    } finally {
      vi.unstubAllGlobals();
    }
  });

  it('supports Cards/List layout toggle and accurately categorizes 12 live+static clubs', async () => {
    const liveClubs = [
      {
        id: 'cms-1',
        slug: 'robotics-guild',
        name: 'AMU Robotics & AI Guild',
        category: 'Technology',
        department: 'Institute of Technology',
        statusLabel: 'Open for Membership',
        meetingSchedule: 'Tuesdays · 17:00',
        memberCount: 190,
        description: 'Autonomous systems, ROS workshops, and campus robotics demos.',
        leadContact: 'Dawit Bekele',
        imageUrl: '/images/union/acad-engineering.jpg',
        imageAlt: 'Robotics lab',
        featured: false,
      },
      {
        id: 'cms-2',
        slug: 'chemistry-society',
        name: 'Natural Sciences Research Circle',
        category: 'Academic',
        department: 'Natural & Computational Sciences',
        statusLabel: 'Open for Membership',
        meetingSchedule: 'Wednesdays · 15:00',
        memberCount: 110,
        description: 'Peer symposia and laboratory outreach.',
        leadContact: 'Hanna Girma',
        imageUrl: '/images/union/club-academic.jpg',
        imageAlt: 'Science circle',
        featured: false,
      },
      {
        id: 'cms-3',
        slug: 'basketball-club',
        name: 'AMU Basketball & Court Union',
        category: 'Sports',
        department: 'Cross-Campus',
        statusLabel: 'Application Required',
        meetingSchedule: 'Saturdays · 15:00',
        memberCount: 145,
        description: 'Inter-college basketball league and open court clinics.',
        leadContact: 'Yonas Tsegaye',
        imageUrl: '/images/union/culture-basketball.jpg',
        imageAlt: 'Basketball court',
        featured: false,
      },
      {
        id: 'cms-4',
        slug: 'red-cross-youth',
        name: 'AMU First Aid & Civic Volunteers',
        category: 'Volunteering',
        department: 'Cross-Campus',
        statusLabel: 'Open for Membership',
        meetingSchedule: 'Sundays · 10:00',
        memberCount: 220,
        description: 'Campus wellness drives and peer health outreach.',
        leadContact: 'Marta Abebe',
        imageUrl: '/images/union/club-volunteer.jpg',
        imageAlt: 'Volunteers',
        featured: false,
      },
      {
        id: 'cms-5',
        slug: 'campus-choir',
        name: 'Chamo Acoustic & Theatre Collective',
        category: 'Arts & Culture',
        department: 'Social Sciences',
        statusLabel: 'Open for Membership',
        meetingSchedule: 'Fridays · 17:30',
        memberCount: 95,
        description: 'Acoustic showcases and dramatic arts.',
        leadContact: 'Kaleb Tesfaye',
        imageUrl: '/images/union/club-culture.jpg',
        imageAlt: 'Theatre collective',
        featured: false,
      },
      {
        id: 'cms-6',
        slug: 'economics-forum',
        name: 'Development Economics & Policy Society',
        category: 'Professional Societies',
        department: 'Social Sciences & Law',
        statusLabel: 'Open for Membership',
        meetingSchedule: 'Thursdays · 16:00',
        memberCount: 120,
        description: 'Regional development panels and policy briefs.',
        leadContact: 'Selamawit Desta',
        imageUrl: '/images/union/clubs-debate.jpg',
        imageAlt: 'Economics forum',
        featured: false,
      },
    ];

    vi.stubGlobal(
      'fetch',
      vi.fn(() =>
        Promise.resolve(
          new Response(
            JSON.stringify({
              hasLiveData: true,
              blocks: [
                {
                  id: 'blk-pres',
                  pageKey: 'community-clubs',
                  sectionKey: 'clubs-president',
                  eyebrow: 'Clubs & Societies President',
                  headline: 'Yohannes Mekonnen',
                  subheadline: 'Main Campus · Room 104 · clubs@amu.edu.et',
                  body: 'Supporting all 12 university student clubs and societies.',
                  ctaLabel: 'Register a New Club',
                  ctaHref: '#register-org',
                  imageUrl: '/images/union/representation-assembly.jpg',
                  imageAlt: 'Yohannes Mekonnen — Clubs & Societies President',
                },
              ],
              news: [],
              activities: [],
              clubs: liveClubs,
              leaders: [],
              opportunities: [],
            }),
            { status: 200, headers: { 'Content-Type': 'application/json' } }
          )
        )
      )
    );

    try {
      render(<CommunityClubsPage />);

      await waitFor(() => {
        expect(screen.getByText('Showing 12 organizations')).toBeInTheDocument();
      });

      // Union Studio short category 'Technology' maps to 'Technology Clubs'
      fireEvent.click(screen.getByRole('button', { name: 'Technology Clubs' }));
      expect(screen.getByText('Showing 2 organizations')).toBeInTheDocument();
      expect(screen.getByText('AMU Robotics & AI Guild')).toBeInTheDocument();

      // Category without featured clubs hides the Featured Organizations heading
      fireEvent.click(screen.getByRole('button', { name: 'Sports Clubs' }));
      expect(screen.getByText('Showing 2 organizations')).toBeInTheDocument();
      expect(screen.queryByText('Featured Organizations')).not.toBeInTheDocument();

      // Switch between Cards and List layout views
      const listBtn = screen.getByRole('button', { name: 'List' });
      const cardsBtn = screen.getByRole('button', { name: 'Cards' });
      fireEvent.click(listBtn);
      expect(listBtn).toHaveAttribute('aria-pressed', 'true');
      expect(cardsBtn).toHaveAttribute('aria-pressed', 'false');

      // Verify overall Clubs & Societies President section renders live block data
      expect(
        screen.getByRole('heading', { name: 'Yohannes Mekonnen' })
      ).toBeInTheDocument();
      expect(
        screen.getByAltText('Yohannes Mekonnen — Clubs & Societies President')
      ).toHaveAttribute('src', '/images/union/representation-assembly.jpg');
    } finally {
      vi.unstubAllGlobals();
    }
  });

  it('surfaces backend errors and only confirms club proposal after POST /api/public/union-intake succeeds', async () => {
    let shouldFail = true;
    const mockFetch = vi.fn(() => {
      if (shouldFail) {
        return Promise.resolve(
          new Response(JSON.stringify({ message: 'Duplicate club proposal pending.' }), {
            status: 400,
            headers: { 'Content-Type': 'application/json' },
          })
        );
      }
      return Promise.resolve(
        new Response(JSON.stringify({ id: 'prop-1', status: 'PENDING' }), {
          status: 201,
          headers: { 'Content-Type': 'application/json' },
        })
      );
    });
    vi.stubGlobal('fetch', mockFetch);

    try {
      render(<RegisterClubModal isOpen onClose={vi.fn()} />);

      fireEvent.change(screen.getByLabelText(/Proposed Organization Name/i), {
        target: { value: 'AMU Solar Builders' },
      });
      fireEvent.change(screen.getByLabelText(/Coordinator Name/i), {
        target: { value: 'Bereket Solomon' },
      });
      fireEvent.change(screen.getByLabelText(/Student ID/i), {
        target: { value: 'nsr/0412/16' },
      });
      fireEvent.change(screen.getByLabelText(/AMU Email/i), {
        target: { value: 'bereket@amu.edu.et' },
      });
      fireEvent.change(screen.getByLabelText(/Mission & Planned Activities/i), {
        target: { value: 'Designing solar microgrids and campus hardware labs.' },
      });

      fireEvent.click(screen.getByRole('button', { name: /Submit Proposal/i }));

      await waitFor(() => {
        expect(screen.getByRole('alert')).toHaveTextContent('Duplicate club proposal pending.');
      });
      expect(
        screen.queryByText(/Proposal received for Student Union review\./i)
      ).not.toBeInTheDocument();

      shouldFail = false;
      fireEvent.click(screen.getByRole('button', { name: /Submit Proposal/i }));

      await waitFor(() => {
        expect(
          screen.getByText(/Proposal received for Student Union review\./i)
        ).toBeInTheDocument();
      });
      expect(mockFetch).toHaveBeenCalledWith(
        '/api/public/union-intake',
        expect.objectContaining({
          method: 'POST',
          body: JSON.stringify({
            kind: 'club-proposal',
            clubName: 'AMU Solar Builders',
            category: 'Academic Clubs',
            proposerName: 'Bereket Solomon',
            proposerEmail: 'bereket@amu.edu.et',
            studentIdCode: 'NSR/0412/16',
            missionSummary: 'Designing solar microgrids and campus hardware labs.',
          }),
        })
      );
    } finally {
      vi.unstubAllGlobals();
    }
  });
});
