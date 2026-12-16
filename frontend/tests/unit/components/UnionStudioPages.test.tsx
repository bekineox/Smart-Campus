import React from 'react';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const { mockFetchWithAuth, mockToastSuccess, mockToastError } = vi.hoisted(() => ({
  mockFetchWithAuth: vi.fn(),
  mockToastSuccess: vi.fn(),
  mockToastError: vi.fn(),
}));

vi.mock('@/lib/api', () => ({
  fetchWithAuth: mockFetchWithAuth,
  logout: vi.fn(),
}));

vi.mock('@/components/providers/toast-provider', () => ({
  useToast: () => ({
    success: mockToastSuccess,
    error: mockToastError,
    info: vi.fn(),
  }),
}));

vi.mock('@/components/layout/topbar', () => ({
  default: ({ title }: { title?: string }) => <header>{title}</header>,
}));

import UnionStudioOverviewPage from '@/app/(portal)/union-studio/page';
import UnionStudioPagesEditor from '@/app/(portal)/union-studio/pages/page';
import UnionStudioNewsPage from '@/app/(portal)/union-studio/news/page';
import UnionStudioClubsPage from '@/app/(portal)/union-studio/clubs/page';

function jsonResponse(body: unknown, status = 200) {
  return Promise.resolve(
    new Response(JSON.stringify(body), {
      status,
      headers: { 'Content-Type': 'application/json' },
    })
  );
}

describe('Union Studio Pages (/union-studio/*)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('renders Studio Overview KPI counts and launchpad links', async () => {
    mockFetchWithAuth.mockImplementation((url: string) => {
      if (url.includes('/blocks')) return jsonResponse({ blocks: [{ id: '1' }, { id: '2' }] });
      if (url.includes('/inbox')) {
        return jsonResponse({
          clubProposals: [{ reviewStatus: 'PENDING' }],
          endorsementRequests: [{ status: 'PENDING' }, { status: 'APPROVED' }],
        });
      }
      return jsonResponse({ items: [{ id: 'a' }] });
    });

    render(<UnionStudioOverviewPage />);

    expect(
      screen.getByRole('heading', { name: /Student Union Content Studio/i })
    ).toBeInTheDocument();

    await waitFor(() => {
      expect(screen.getAllByText('2').length).toBeGreaterThanOrEqual(2);
    });

    expect(screen.getByRole('link', { name: /Pages & Photos/i })).toHaveAttribute(
      'href',
      '/union-studio/pages'
    );
    expect(screen.getByRole('link', { name: /Leadership Roster/i })).toHaveAttribute(
      'href',
      '/union-studio/leadership'
    );
  });

  it('loads Pages & Photos editor, switches sections, and saves updated headline + photo', async () => {
    mockFetchWithAuth.mockImplementation((url: string, init?: RequestInit) => {
      if (init?.method === 'PUT') {
        return jsonResponse({
          block: {
            id: 'blk-about',
            pageKey: 'about',
            sectionKey: 'hero',
            headline: 'Updated AMU Student Mandate',
            imageUrl: '/images/union/about-hero.jpg',
          },
        });
      }
      return jsonResponse({ blocks: [] });
    });

    render(<UnionStudioPagesEditor />);

    await waitFor(() => {
      expect(screen.getAllByRole('button', { name: /About Us/i }).length).toBeGreaterThanOrEqual(2);
    });

    fireEvent.click(screen.getAllByRole('button', { name: /About Us/i })[0]);
    const headlineInput = screen.getByLabelText(/Main Headline/i);
    fireEvent.change(headlineInput, { target: { value: 'Updated AMU Student Mandate' } });
    fireEvent.click(screen.getByRole('button', { name: /Save Section Changes/i }));

    await waitFor(() => {
      expect(mockToastSuccess).toHaveBeenCalledWith(
        expect.stringContaining('Saved About Us')
      );
    });
  });

  it('publishes a new dispatch in Newsroom Dispatch', async () => {
    mockFetchWithAuth.mockImplementation((_url: string, init?: RequestInit) => {
      if (init?.method === 'POST') {
        return jsonResponse({ item: { id: 'n-1', title: 'Exam Library Extension Notice' } }, 201);
      }
      return jsonResponse({ items: [] });
    });

    render(<UnionStudioNewsPage />);

    await waitFor(() => {
      expect(screen.getByLabelText(/Headline/i)).toBeInTheDocument();
    });

    fireEvent.change(screen.getByLabelText(/Headline/i), {
      target: { value: 'Exam Library Extension Notice' },
    });
    fireEvent.change(screen.getByLabelText(/Lead Summary/i), {
      target: { value: 'Reading halls stay open through final examinations across Main Campus.' },
    });
    fireEvent.click(screen.getByRole('button', { name: /Publish Dispatch/i }));

    await waitFor(() => {
      expect(mockToastSuccess).toHaveBeenCalledWith('Dispatch published');
    });
  });

  it('switches to Student Club Proposals inbox and approves a pending charter', async () => {
    mockFetchWithAuth.mockImplementation((url: string, init?: RequestInit) => {
      if (init?.method === 'PATCH') {
        return jsonResponse({ item: { id: 'prop-1', reviewStatus: 'APPROVED' } });
      }
      if (url.includes('/inbox')) {
        return jsonResponse({
          clubProposals: [
            {
              id: 'prop-1',
              clubName: 'AMU AI & Civic Research Circle',
              category: 'Technology',
              proposerName: 'Kebede Lemma',
              proposerEmail: 'kebede@amu.edu.et',
              studentIdCode: 'AMU/0912/16',
              missionSummary: 'Applying machine learning to Rift Valley environmental data.',
              reviewStatus: 'PENDING',
              createdAt: '2026-12-15T10:00:00.000Z',
            },
          ],
        });
      }
      return jsonResponse({ items: [] });
    });

    render(<UnionStudioClubsPage />);

    await waitFor(() => {
      expect(screen.getByRole('button', { name: /New Charter Proposals \(1\)/i })).toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole('button', { name: /New Charter Proposals \(1\)/i }));
    expect(screen.getByText('AMU AI & Civic Research Circle')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Approve/i }));

    await waitFor(() => {
      expect(mockToastSuccess).toHaveBeenCalledWith('Club proposal approved');
    });
  });

  it('supports Campus Library preset selection and Key Takeaways list builder', async () => {
    mockFetchWithAuth.mockImplementation((_url: string, init?: RequestInit) => {
      if (init?.method === 'POST') {
        return jsonResponse({ item: { id: 'n-2', title: 'Campus Tech Showcase' } }, 201);
      }
      return jsonResponse({ items: [] });
    });

    render(<UnionStudioNewsPage />);

    await waitFor(() => {
      expect(screen.getByLabelText(/Headline/i)).toBeInTheDocument();
    });

    // Open Campus Media Library and pick a preset image
    fireEvent.click(screen.getByRole('button', { name: /Campus Library/i }));
    fireEvent.click(screen.getByRole('button', { name: /Computing & Innovation Lab/i }));
    expect(screen.getByText(/acad-cs\.jpg/i)).toBeInTheDocument();

    // Add structured takeaway bullet via StudioListBuilder
    const takeawayInput = screen.getByLabelText(/Key Takeaways/i);
    fireEvent.change(takeawayInput, { target: { value: 'Student prototypes open at 14:00' } });
    fireEvent.click(screen.getByRole('button', { name: /^Add$/i }));
    expect(screen.getByText('Student prototypes open at 14:00')).toBeInTheDocument();
  });

  it('saves a club with Club President name and photo in Clubs & Proposals', async () => {
    let savedBody: Record<string, unknown> | null = null;
    mockFetchWithAuth.mockImplementation((url: string, init?: RequestInit) => {
      if (url.includes('/api/union-cms/clubs') && init?.method === 'POST') {
        savedBody = JSON.parse(String(init.body)) as Record<string, unknown>;
        return jsonResponse({ item: { id: 'club-new', name: savedBody.name } }, 201);
      }
      if (url.includes('/inbox')) {
        return jsonResponse({ clubProposals: [] });
      }
      return jsonResponse({ items: [] });
    });

    render(<UnionStudioClubsPage />);

    await waitFor(() => {
      expect(screen.getByLabelText(/Organization Name/i)).toBeInTheDocument();
    });

    fireEvent.change(screen.getByLabelText(/Organization Name/i), {
      target: { value: 'AMU Astronomy Circle' },
    });
    fireEvent.change(screen.getByLabelText(/Club President Name/i), {
      target: { value: 'Yohannes Mekonnen' },
    });

    // Pick a president portrait using the Campus Library inside the Club President Photo field
    const libraryButtons = screen.getAllByRole('button', { name: /Campus Library/i });
    fireEvent.click(libraryButtons[1]);
    fireEvent.click(screen.getByRole('button', { name: /Student Senate Portrait/i }));

    fireEvent.change(screen.getByLabelText(/^Description$/i), {
      target: { value: 'Telescope nights and astrophysics seminars for students.' },
    });

    fireEvent.click(screen.getByRole('button', { name: /Save Club/i }));

    await waitFor(() => {
      expect(mockToastSuccess).toHaveBeenCalledWith('Club published');
    });
    expect(savedBody).toMatchObject({
      name: 'AMU Astronomy Circle',
      presidentName: 'Yohannes Mekonnen',
      presidentPhotoUrl: '/images/union/representation-assembly.jpg',
      registrationOpen: true,
    });
  });

  it('filters Member Registrations per club, approves members, and exports Excel (.xlsx)', async () => {
    const createObjectUrlSpy = vi.fn(() => 'blob:mock-xlsx');
    const revokeObjectUrlSpy = vi.fn();
    Object.defineProperty(URL, 'createObjectURL', {
      value: createObjectUrlSpy,
      configurable: true,
      writable: true,
    });
    Object.defineProperty(URL, 'revokeObjectURL', {
      value: revokeObjectUrlSpy,
      configurable: true,
      writable: true,
    });

    mockFetchWithAuth.mockImplementation((url: string, init?: RequestInit) => {
      if (init?.method === 'PATCH') {
        return jsonResponse({ item: { id: 'reg-1', status: 'APPROVED' } });
      }
      if (url.includes('/inbox')) {
        return jsonResponse({
          clubProposals: [],
          clubRegistrations: [
            {
              id: 'reg-1',
              clubName: 'AMU Robotics & AI Guild',
              clubSlug: 'amu-robotics-ai-guild',
              studentName: 'Hanna Tesfaye',
              studentIdCode: 'NSR/2045/16',
              department: 'Software Engineering',
              yearLevel: '3rd Year',
              phone: '+251911223344',
              email: 'hanna@amu.edu.et',
              interestNote: 'ROS lab',
              status: 'PENDING',
              createdAt: '2026-12-16T10:00:00.000Z',
            },
            {
              id: 'reg-2',
              clubName: 'AMU Debate & Civic Forum',
              clubSlug: 'amu-debate-civic-forum',
              studentName: 'Samuel Girma',
              studentIdCode: 'NSR/1180/16',
              department: 'Law',
              yearLevel: '2nd Year',
              phone: null,
              email: null,
              interestNote: null,
              status: 'APPROVED',
              createdAt: '2026-12-16T11:00:00.000Z',
            },
          ],
        });
      }
      return jsonResponse({ items: [] });
    });

    render(<UnionStudioClubsPage />);

    await waitFor(() => {
      expect(screen.getByRole('button', { name: /Member Registrations \(2\)/i })).toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole('button', { name: /Member Registrations \(2\)/i }));
    expect(screen.getByText('Hanna Tesfaye')).toBeInTheDocument();
    expect(screen.getByText('Samuel Girma')).toBeInTheDocument();

    // Filter to a specific club and export Excel
    fireEvent.click(screen.getByRole('button', { name: /AMU Robotics & AI Guild \(1\)/i }));
    expect(screen.getByText('Hanna Tesfaye')).toBeInTheDocument();
    expect(screen.queryByText('Samuel Girma')).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Export Excel \(\.xlsx\)/i }));
    expect(createObjectUrlSpy).toHaveBeenCalledTimes(1);
    expect(mockToastSuccess).toHaveBeenCalledWith(
      'Exported 1 member(s) for AMU Robotics & AI Guild (.xlsx)'
    );

    // Approve registration
    fireEvent.click(screen.getByRole('button', { name: /Approve/i }));
    await waitFor(() => {
      expect(mockToastSuccess).toHaveBeenCalledWith('Member registration approved');
    });
  });
});
