import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { PortalShell } from '@/components/layout/portal-shell';
import PageTopbar from '@/components/layout/page-topbar';
import { markAuthenticated } from '@/lib/api';
import { STAFF_MANAGER_ROUTES } from '@/lib/navigation.config';
import ReportIssueQrRedirectPage from '@/app/report-issue/page';
import { QrStickerPreviewClient } from '@/features/issues/components/QrStickerPreviewClient';
import { QrStickerStudio } from '@/features/issues/components/QrStickerStudio';

const fetchMock = vi.fn();
const pushMock = vi.fn();
const replaceMock = vi.fn();
let currentPathname = '/admin/qr-stickers/preview';
let currentSearchParams = new URLSearchParams(
  'building=Science+Building&room=Lab+204&assetId=ASSET-SCI-204&category=CLASSROOM&lat=9.0348&lng=38.7621'
);

vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: pushMock, replace: replaceMock }),
  useSearchParams: () => currentSearchParams,
  usePathname: () => currentPathname,
}));

vi.mock('@/lib/api', () => ({
  fetchWithAuth: (...args: unknown[]) => fetchMock(...args),
  markAuthenticated: vi.fn(),
}));

vi.mock('@/components/layout/sidebar', () => ({
  default: () => <aside data-testid="sidebar" />,
}));

vi.mock('@/components/layout/sidebar-context', () => ({
  useSidebar: () => ({ collapsed: false, isMobile: false }),
  SIDEBAR_WIDTH: 256,
  SIDEBAR_COLLAPSED_WIDTH: 68,
}));

vi.mock('@/components/layout/topbar', () => ({
  default: ({ title }: { title?: string }) => <div data-testid="topbar">{title}</div>,
}));

function renderWithQuery(ui: React.ReactNode) {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return render(<QueryClientProvider client={client}>{ui}</QueryClientProvider>);
}

describe('QR Test Scan role routing & PortalShell session preservation', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    currentPathname = '/admin/qr-stickers/preview';
    currentSearchParams = new URLSearchParams(
      'building=Science+Building&room=Lab+204&assetId=ASSET-SCI-204&category=CLASSROOM&lat=9.0348&lng=38.7621'
    );
  });

  it('PortalShell redirects mismatched authenticated roles to their own dashboard instead of /login', async () => {
    fetchMock.mockResolvedValueOnce(
      new Response(JSON.stringify({ id: 'admin-1', role: 'ADMIN', name: 'Admin' }), {
        status: 200,
      })
    );

    render(
      <PortalShell requiredRole="STUDENT">
        <div>Student Content</div>
      </PortalShell>
    );

    // Must not render children before session verification completes
    expect(screen.queryByText('Student Content')).not.toBeInTheDocument();

    await waitFor(() => {
      expect(replaceMock).toHaveBeenCalledWith('/admin/dashboard');
    });
    expect(pushMock).not.toHaveBeenCalledWith('/login');
    expect(screen.queryByText('Student Content')).not.toBeInTheDocument();
  });

  it('ReportIssueQrRedirectPage routes Admin, Staff, and Student to their role-appropriate QR screens', async () => {
    fetchMock.mockResolvedValueOnce(
      new Response(JSON.stringify({ role: 'ADMIN' }), { status: 200 })
    );
    const { unmount } = render(<ReportIssueQrRedirectPage />);
    await waitFor(() => {
      expect(replaceMock).toHaveBeenCalledWith(
        expect.stringContaining('/admin/qr-stickers/preview?')
      );
    });
    unmount();

    vi.clearAllMocks();
    fetchMock.mockResolvedValueOnce(
      new Response(JSON.stringify({ role: 'STAFF' }), { status: 200 })
    );
    const r2 = render(<ReportIssueQrRedirectPage />);
    await waitFor(() => {
      expect(replaceMock).toHaveBeenCalledWith(
        expect.stringContaining('/department/qr-stickers/preview?')
      );
    });
    r2.unmount();

    vi.clearAllMocks();
    fetchMock.mockResolvedValueOnce(
      new Response(JSON.stringify({ role: 'STUDENT' }), { status: 200 })
    );
    render(<ReportIssueQrRedirectPage />);
    await waitFor(() => {
      expect(replaceMock).toHaveBeenCalledWith(
        expect.stringContaining('/student/report-issue?')
      );
    });
  });

  it('QrStickerPreviewClient displays scanned location, routing target, and live room history', async () => {
    fetchMock.mockImplementation((url: string) => {
      if (url === '/api/categories') {
        return Promise.resolve(
          new Response(
            JSON.stringify({
              categories: [
                {
                  value: 'CLASSROOM',
                  label: 'Classroom',
                  emoji: '📚',
                  prefix: 'CLS',
                  departmentId: 'dept-cls',
                  departmentName: 'Classroom',
                  isOperational: true,
                  isCore: true,
                  isReportable: true,
                },
              ],
              reportable: [],
            }),
            { status: 200 }
          )
        );
      }
      if (url.startsWith('/api/issues/location-history?')) {
        return Promise.resolve(
          new Response(
            JSON.stringify({
              openIssues: [
                {
                  id: 'issue-99',
                  title: 'Projector bulb dim in Lab 204',
                  status: 'IN_PROGRESS',
                  supportVotesCount: 5,
                  affectedStudentsCount: 14,
                  createdAt: new Date().toISOString(),
                },
              ],
              recentResolved: [],
              totalResolvedAtLocation: 2,
            }),
            { status: 200 }
          )
        );
      }
      return Promise.resolve(new Response('{}', { status: 200 }));
    });

    renderWithQuery(<QrStickerPreviewClient portal="admin" />);

    await waitFor(() => {
      expect(screen.getByText('Science Building')).toBeInTheDocument();
    });
    expect(screen.getByText('ASSET-SCI-204')).toBeInTheDocument();
    expect(screen.getAllByText('Classroom').length).toBeGreaterThanOrEqual(2);
    await waitFor(() => {
      expect(screen.getByText('Projector bulb dim in Lab 204')).toBeInTheDocument();
    });
  });

  it('PortalShell blocks non-manager technicians from manager-only department routes and redirects', async () => {
    currentPathname = '/department/qr-stickers';
    fetchMock.mockResolvedValueOnce(
      new Response(
        JSON.stringify({ id: 'tech-1', role: 'STAFF', isManager: false, name: 'Alex Tech' }),
        { status: 200 }
      )
    );

    render(
      <PortalShell
        requiredRole="STAFF"
        managerOnlyRoutes={STAFF_MANAGER_ROUTES}
        nonManagerFallbackRoute="/department/dashboard"
      >
        <div>Secret Sticker Studio</div>
      </PortalShell>
    );

    expect(screen.queryByText('Secret Sticker Studio')).not.toBeInTheDocument();

    await waitFor(() => {
      expect(replaceMock).toHaveBeenCalledWith('/department/dashboard');
    });
    expect(screen.queryByText('Secret Sticker Studio')).not.toBeInTheDocument();
  });

  it('PortalShell allows managers on /department/qr-stickers and regular technicians on /department/qr-stickers/preview', async () => {
    currentPathname = '/department/qr-stickers';
    fetchMock.mockResolvedValueOnce(
      new Response(
        JSON.stringify({ id: 'mgr-1', role: 'STAFF', isManager: true, name: 'Manager' }),
        { status: 200 }
      )
    );

    const { unmount } = render(
      <PortalShell
        requiredRole="STAFF"
        managerOnlyRoutes={STAFF_MANAGER_ROUTES}
        nonManagerFallbackRoute="/department/dashboard"
      >
        <div>Manager Sticker Studio</div>
      </PortalShell>
    );

    await waitFor(() => {
      expect(screen.getByText('Manager Sticker Studio')).toBeInTheDocument();
    });
    expect(replaceMock).not.toHaveBeenCalled();
    unmount();

    vi.clearAllMocks();
    currentPathname = '/department/qr-stickers/preview';
    fetchMock.mockResolvedValueOnce(
      new Response(
        JSON.stringify({ id: 'tech-1', role: 'STAFF', isManager: false, name: 'Alex Tech' }),
        { status: 200 }
      )
    );

    render(
      <PortalShell
        requiredRole="STAFF"
        managerOnlyRoutes={STAFF_MANAGER_ROUTES}
        nonManagerFallbackRoute="/department/dashboard"
      >
        <div>Field Scan Preview</div>
      </PortalShell>
    );

    expect(screen.queryByText('Field Scan Preview')).not.toBeInTheDocument();
    await waitFor(() => {
      expect(screen.getByText('Field Scan Preview')).toBeInTheDocument();
    });
    expect(replaceMock).not.toHaveBeenCalled();
  });

  it('PortalShell renders a single persistent topbar driven by PageTopbar title registration', async () => {
    currentPathname = '/student/dashboard';
    fetchMock.mockResolvedValueOnce(
      new Response(JSON.stringify({ id: 'stu-1', role: 'STUDENT', name: 'Sam' }), { status: 200 })
    );

    render(
      <PortalShell requiredRole="STUDENT">
        <PageTopbar title="Campus Issue Tracker" subtitle="Track reports" />
        <div>Dashboard Body</div>
      </PortalShell>
    );

    await waitFor(() => {
      expect(screen.getByText('Dashboard Body')).toBeInTheDocument();
    });
    await waitFor(() => {
      expect(screen.getByTestId('topbar')).toHaveTextContent('Campus Issue Tracker');
    });
    expect(screen.getAllByTestId('topbar')).toHaveLength(1);
  });

  it('PortalShell paints immediately from server-hydrated initialUser without a client profile fetch', async () => {
    currentPathname = '/student/dashboard';
    localStorage.clear();

    render(
      <PortalShell
        requiredRole="STUDENT"
        initialUser={{
          id: 'stu-1',
          email: 'sam@campus.edu',
          name: 'Sam Student',
          role: 'STUDENT',
          departmentId: null,
          isManager: false,
        }}
      >
        <div>Dashboard Body</div>
      </PortalShell>
    );

    // Immediate paint: no verifying spinner, no /api/auth/profile round-trip.
    expect(screen.getByText('Dashboard Body')).toBeInTheDocument();
    expect(screen.queryByText(/Verifying session/i)).not.toBeInTheDocument();
    expect(screen.getByTestId('topbar')).toBeInTheDocument();
    expect(fetchMock).not.toHaveBeenCalled();
    expect(markAuthenticated).toHaveBeenCalledWith(
      expect.objectContaining({ id: 'stu-1', role: 'STUDENT' })
    );
  });

  it('QrStickerStudio hides creation form and shows manager guard when technician is not a manager', async () => {
    currentPathname = '/department/qr-stickers';
    fetchMock.mockImplementation((url: string) => {
      if (url === '/api/auth/profile') {
        return Promise.resolve(
          new Response(JSON.stringify({ id: 'tech-1', role: 'STAFF', isManager: false }), { status: 200 })
        );
      }
      if (url === '/api/categories') {
        return Promise.resolve(new Response(JSON.stringify({ categories: [], reportable: [] }), { status: 200 }));
      }
      if (url === '/api/assets') {
        return Promise.resolve(new Response(JSON.stringify({ assets: [], buildings: [] }), { status: 200 }));
      }
      return Promise.resolve(new Response('{}', { status: 200 }));
    });

    render(<QrStickerStudio portal="department" />);

    await waitFor(() => {
      expect(screen.getByText('Manager access required')).toBeInTheDocument();
    });
    expect(screen.queryByText('Create Room / Asset Sticker')).not.toBeInTheDocument();
  });
});
