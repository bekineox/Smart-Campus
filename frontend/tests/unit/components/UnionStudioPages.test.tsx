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
import {
  UnionStudioPagesEditor,
  UnionStudioPagesEditor as ScopedUnionStudioPagesEditor,
} from '@/features/union-cms/components/UnionStudioPagesEditor';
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

  it('opens scoped to a specific public page when initialPageKey and lockPageFilter are provided', async () => {
    mockFetchWithAuth.mockImplementation(() => jsonResponse({ blocks: [] }));

    render(
      <ScopedUnionStudioPagesEditor
        initialPageKey="community-clubs"
        lockPageFilter
        pageTitle="Customize Clubs & Organizations"
      />
    );

    await waitFor(() => {
      expect(
        screen.getByRole('heading', { name: /Community: Clubs & Organizations — Clubs Directory Hero/i })
      ).toBeInTheDocument();
    });
    expect(screen.getByText(/Page Sections \(/i)).toBeInTheDocument();
    expect(screen.queryByRole('combobox', { name: /Filter by public page/i })).not.toBeInTheDocument();
  }, 15000);

  it('renders Studio Overview KPI counts and launchpad links', async () => {
    mockFetchWithAuth.mockImplementation((url: string) => {
      if (url.includes('/blocks')) {
        return jsonResponse({
          blocks: [
            { id: '1', pageKey: 'home', sectionKey: 'hero' },
            { id: '2', pageKey: 'about', sectionKey: 'hero' },
          ],
        });
      }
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
      screen.getByRole('heading', { name: /^Union Studio$/i })
    ).toBeInTheDocument();

    await waitFor(() => {
      expect(screen.getAllByText('2').length).toBeGreaterThanOrEqual(2);
    });

    expect(screen.getByRole('link', { name: /Home/i })).toHaveAttribute(
      'href',
      '/union-studio/pages/home'
    );
    expect(screen.getByRole('link', { name: /About/i })).toHaveAttribute(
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

    const pageSelect = screen.getByLabelText(/Filter by public page/i) as HTMLSelectElement;
    expect(pageSelect).toBeInTheDocument();
    fireEvent.change(pageSelect, { target: { value: 'services-report' } });
    expect(
      screen.getAllByRole('button', { name: /Service: Report a Campus Issue/i }).length
    ).toBeGreaterThanOrEqual(2);
    expect(screen.getByRole('button', { name: /Undo Last Save/i })).toBeInTheDocument();
  }, 15000);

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

  it('lists built-in sample dispatches for editing and preserves sample slug when saved', async () => {
    let savedPayload: Record<string, unknown> | null = null;
    mockFetchWithAuth.mockImplementation((_url: string, init?: RequestInit) => {
      if (init?.method === 'POST') {
        savedPayload = JSON.parse(String(init.body ?? '{}')) as Record<string, unknown>;
        return jsonResponse({
          item: {
            id: 'n-sample-1',
            slug: 'extended-24-hour-library-access',
            title: String(savedPayload.title ?? ''),
          },
        }, 201);
      }
      return jsonResponse({ items: [] });
    });

    render(<UnionStudioNewsPage />);

    const editSampleBtn = await screen.findByRole('button', {
      name: /Edit Extended 24-Hour Library Access Approved for Final Examination Weeks/i,
    });
    expect(screen.getByText(/Dispatches \(6\)/i)).toBeInTheDocument();

    fireEvent.click(editSampleBtn);

    expect(screen.getByLabelText(/Headline/i)).toHaveValue(
      'Extended 24-Hour Library Access Approved for Final Examination Weeks',
    );

    fireEvent.change(screen.getByLabelText(/Headline/i), {
      target: { value: 'Extended 24/7 Library & Lab Access Approved' },
    });
    fireEvent.click(screen.getByRole('button', { name: /Save & Publish Sample/i }));

    await waitFor(() => {
      expect(mockToastSuccess).toHaveBeenCalledWith('Sample dispatch customized and published');
    });
    expect(savedPayload).toMatchObject({
      slug: 'extended-24-hour-library-access',
      title: 'Extended 24/7 Library & Lab Access Approved',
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

  it('saves overall Clubs President photo and profile in Union Studio Clubs', async () => {
    let savedBlock: Record<string, unknown> | null = null;
    mockFetchWithAuth.mockImplementation((url: string, init?: RequestInit) => {
      if (url.includes('/api/union-cms/blocks') && init?.method === 'PUT') {
        savedBlock = JSON.parse(String(init.body)) as Record<string, unknown>;
        return jsonResponse({ block: { id: 'blk-pres', ...savedBlock } });
      }
      if (url.includes('/api/union-cms/blocks')) {
        return jsonResponse({ blocks: [] });
      }
      if (url.includes('/inbox')) {
        return jsonResponse({ clubProposals: [], clubRegistrations: [] });
      }
      return jsonResponse({ items: [] });
    });

    render(<UnionStudioClubsPage />);

    await waitFor(() => {
      expect(screen.getByRole('button', { name: /Clubs President/i })).toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole('button', { name: /Clubs President/i }));

    fireEvent.change(screen.getByLabelText(/President Full Name/i), {
      target: { value: 'Yohannes Mekonnen' },
    });

    fireEvent.click(screen.getByRole('button', { name: /Campus Library/i }));
    fireEvent.click(screen.getByRole('button', { name: /Student Senate Portrait/i }));

    fireEvent.click(screen.getByRole('button', { name: /Save Clubs President/i }));

    await waitFor(() => {
      expect(mockToastSuccess).toHaveBeenCalledWith('Clubs President profile saved');
    });
    expect(savedBlock).toMatchObject({
      pageKey: 'community-clubs',
      sectionKey: 'clubs-president',
      headline: 'Yohannes Mekonnen',
      imageUrl: '/images/union/representation-assembly.jpg',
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

  it('shows all published clubs including built-in societies and toggles registration status in 1 click', async () => {
    let savedClubBody: Record<string, unknown> | null = null;
    mockFetchWithAuth.mockImplementation((url: string, init?: RequestInit) => {
      if (url.includes('/api/union-cms/clubs') && init?.method === 'POST') {
        savedClubBody = JSON.parse(String(init.body)) as Record<string, unknown>;
        return jsonResponse({ item: { id: 'club-saved', ...savedClubBody } }, 201);
      }
      if (url.includes('/api/union-cms/blocks')) {
        return jsonResponse({ blocks: [] });
      }
      if (url.includes('/inbox')) {
        return jsonResponse({ clubProposals: [], clubRegistrations: [] });
      }
      return jsonResponse({
        items: [
          {
            id: 'cms-club-1',
            slug: 'amu-robotics-guild',
            name: 'AMU Robotics & AI Guild',
            category: 'Technology Clubs',
            department: 'Institute of Technology',
            statusLabel: 'Open for Membership',
            meetingSchedule: 'Tuesdays · 17:00',
            memberCount: 190,
            description: 'Autonomous systems and robotics workshops.',
            leadContact: 'Dawit Bekele',
            imageUrl: '/images/union/acad-engineering.jpg',
            imageAlt: 'Robotics lab',
            featured: false,
            published: true,
            registrationOpen: true,
          },
        ],
      });
    });

    render(<UnionStudioClubsPage />);

    // 1 CMS club + 6 built-in published clubs = 7 clubs total
    await waitFor(() => {
      expect(screen.getByRole('button', { name: /Published Clubs \(7\)/i })).toBeInTheDocument();
    });

    expect(screen.getByText('AMU Robotics & AI Guild')).toBeInTheDocument();
    expect(screen.getByText('AMU Engineering & Innovation Society')).toBeInTheDocument();

    fireEvent.click(
      screen.getByRole('button', {
        name: /Close registration for AMU Engineering & Innovation Society/i,
      })
    );

    await waitFor(() => {
      expect(mockToastSuccess).toHaveBeenCalledWith(
        'Registration closed for AMU Engineering & Innovation Society'
      );
    });

    expect(savedClubBody).toMatchObject({
      name: 'AMU Engineering & Innovation Society',
      registrationOpen: false,
      statusLabel: 'Registration Closed',
    });
  });

  it('edits site announcement banner, section cards metaJson, guards unsaved switches, and shows pending club sign-ups on Overview', async () => {
    let savedBlockPayload: Record<string, unknown> | null = null;
    mockFetchWithAuth.mockImplementation((url: string, init?: RequestInit) => {
      if (init?.method === 'PUT' && url.includes('/blocks')) {
        savedBlockPayload = JSON.parse(String(init.body || '{}'));
        return jsonResponse({
          block: {
            id: 'blk-header',
            pageKey: String(savedBlockPayload?.pageKey || 'site'),
            sectionKey: String(savedBlockPayload?.sectionKey || 'header'),
            headline: String(savedBlockPayload?.headline || 'AMU Student Union'),
            metaJson: savedBlockPayload?.metaJson ?? null,
          },
        });
      }
      if (url.includes('/blocks')) return jsonResponse({ blocks: [] });
      if (url.includes('/inbox')) {
        return jsonResponse({
          clubProposals: [],
          endorsementRequests: [],
          clubRegistrations: [
            { id: 'reg-1', studentName: 'Abebe Bikila', status: 'PENDING', club: { name: 'Robotics' } },
          ],
        });
      }
      return jsonResponse({ items: [] });
    });

    const { unmount } = render(<UnionStudioOverviewPage />);
    await waitFor(() => {
      expect(screen.getByText(/Club Member Sign-ups \(1\)/i)).toBeInTheDocument();
    });
    unmount();

    render(<UnionStudioPagesEditor />);
    await waitFor(() => {
      expect(screen.getByLabelText(/Filter by public page/i)).toBeInTheDocument();
    });

    const pageSelect = screen.getByLabelText(/Filter by public page/i) as HTMLSelectElement;
    fireEvent.change(pageSelect, { target: { value: 'site' } });

    fireEvent.click(screen.getAllByRole('button', { name: /Header Brand & Announcement Bar/i })[0]);
    fireEvent.change(screen.getByLabelText(/Announcement Message/i), {
      target: { value: 'Student Election Nominations Open!' },
    });

    // Switching section while dirty prompts confirmation dialog
    fireEvent.click(
      screen.getAllByRole('button', { name: /Footer Contact, Address & Social Links/i })[0]
    );
    expect(screen.getByText(/Discard unsaved changes\?/i)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /Cancel/i }));

    fireEvent.click(screen.getByRole('button', { name: /Save Section Changes/i }));
    await waitFor(() => {
      expect(savedBlockPayload).toMatchObject({
        pageKey: 'site',
        sectionKey: 'header',
        metaJson: expect.objectContaining({
          bannerText: 'Student Election Nominations Open!',
        }),
      });
    });
  }, 15000);

  it('allows setting and saving Hero background video URL on Home Page -> Hero Banner', async () => {
    let savedHeroBody: Record<string, unknown> | null = null;
    mockFetchWithAuth.mockImplementation((url: string, init?: RequestInit) => {
      if (init?.method === 'PUT' && url.includes('/blocks')) {
        savedHeroBody = JSON.parse(String(init.body || '{}'));
        return jsonResponse({
          block: {
            id: 'blk-home-hero',
            pageKey: 'home',
            sectionKey: 'hero',
            headline: 'Where voices become a force.',
            metaJson: savedHeroBody?.metaJson ?? null,
          },
        });
      }
      return jsonResponse({ blocks: [] });
    });

    render(<UnionStudioPagesEditor />);
    await waitFor(() => {
      expect(screen.getByLabelText(/Filter by public page/i)).toBeInTheDocument();
    });

    const pageSelect = screen.getByLabelText(/Filter by public page/i) as HTMLSelectElement;
    fireEvent.change(pageSelect, { target: { value: 'home' } });

    fireEvent.click(screen.getAllByRole('button', { name: /Hero Banner/i })[0]);
    fireEvent.click(screen.getByRole('button', { name: /Paste Cloudinary URL/i }));
    fireEvent.change(screen.getByLabelText(/Direct Cloudinary Video URL/i), {
      target: { value: 'https://res.cloudinary.com/demo/video/upload/smart-campus/union/amu-hero.mp4' },
    });

    fireEvent.click(screen.getByRole('button', { name: /Save Section Changes/i }));
    await waitFor(() => {
      expect(savedHeroBody).toMatchObject({
        pageKey: 'home',
        sectionKey: 'hero',
        metaJson: expect.objectContaining({
          videoUrl: 'https://res.cloudinary.com/demo/video/upload/smart-campus/union/amu-hero.mp4',
        }),
      });
    });
  }, 15000);
});
