import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { PortalShell } from '@/components/layout/portal-shell';
import ReportIssueQrRedirectPage from '@/app/report-issue/page';
import { QrStickerPreviewClient } from '@/features/issues/components/QrStickerPreviewClient';

const fetchMock = vi.fn();
const pushMock = vi.fn();
const replaceMock = vi.fn();
let currentSearchParams = new URLSearchParams(
  'building=Science+Building&room=Lab+204&assetId=ASSET-SCI-204&category=CLASSROOM&lat=9.0348&lng=38.7621'
);

vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: pushMock, replace: replaceMock }),
  useSearchParams: () => currentSearchParams,
  usePathname: () => '/admin/qr-stickers/preview',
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

    await waitFor(() => {
      expect(replaceMock).toHaveBeenCalledWith('/admin/dashboard');
    });
    expect(pushMock).not.toHaveBeenCalledWith('/login');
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
});
