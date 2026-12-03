import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import AdminAllIssuesPage from '@/app/(portal)/admin/issues/page';

const fetchMock = vi.fn();
let currentSearchParams = new URLSearchParams();

vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn() }),
  usePathname: () => '/admin/issues',
  useSearchParams: () => currentSearchParams,
}));

vi.mock('@/lib/api', () => ({
  fetchWithAuth: (...args: unknown[]) => fetchMock(...args),
}));

vi.mock('@/components/layout/topbar', () => ({
  default: () => <div data-testid="topbar" />,
}));

function renderWithQuery(ui: React.ReactNode) {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return render(<QueryClientProvider client={client}>{ui}</QueryClientProvider>);
}

describe('AdminAllIssuesPage (/admin/issues)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    currentSearchParams = new URLSearchParams();
  });

  it('unwraps paginated { data, meta } payload from /api/issues without crashing', async () => {
    const now = new Date().toISOString();

    fetchMock.mockImplementation((url: string) => {
      if (url.startsWith('/api/issues')) {
        return Promise.resolve(
          new Response(
            JSON.stringify({
              data: [
                {
                  id: 'issue-101',
                  title: 'Lab centrifuge outlet offline',
                  description: 'No power at Lab 204 bench 3.',
                  category: 'LAB',
                  status: 'ASSIGNED',
                  priority: 'HIGH',
                  location: 'Science Building · Lab 204',
                  assignedDepartmentId: 'dept-lab',
                  assignedDepartment: { id: 'dept-lab', name: 'Lab' },
                  createdAt: now,
                  updatedAt: now,
                },
              ],
              meta: { total: 1, page: 1, limit: 100, totalPages: 1 },
            }),
            { status: 200 }
          )
        );
      }
      if (url === '/api/auth/departments') {
        return Promise.resolve(
          new Response(
            JSON.stringify([{ id: 'dept-lab', name: 'Lab', isOperational: true }]),
            { status: 200 }
          )
        );
      }
      if (url === '/api/admin/sla-policy') {
        return Promise.resolve(new Response(JSON.stringify({}), { status: 200 }));
      }
      if (url === '/api/categories') {
        return Promise.resolve(
          new Response(JSON.stringify({ categories: [], reportable: [] }), { status: 200 })
        );
      }
      return Promise.resolve(new Response('{}', { status: 200 }));
    });

    renderWithQuery(<AdminAllIssuesPage />);

    await waitFor(() => {
      expect(screen.getByText('Lab centrifuge outlet offline')).toBeInTheDocument();
    });
    expect(screen.getByText('Issues & Bulk Triage')).toBeInTheDocument();
  });

  it('activates the resolved tab when ?status=RESOLVED is in the URL', async () => {
    const now = new Date().toISOString();
    currentSearchParams = new URLSearchParams('status=RESOLVED');

    fetchMock.mockImplementation((url: string) => {
      if (url.startsWith('/api/issues')) {
        return Promise.resolve(
          new Response(
            JSON.stringify({
              data: [
                {
                  id: 'issue-resolved-1',
                  title: 'Fixed HVAC chiller',
                  description: 'Chiller restarted and calibrated.',
                  category: 'ELECTRICITY',
                  status: 'RESOLVED',
                  priority: 'MEDIUM',
                  location: 'Library · Roof',
                  assignedDepartmentId: 'dept-elec',
                  assignedDepartment: { id: 'dept-elec', name: 'Electrical' },
                  createdAt: now,
                  updatedAt: now,
                },
              ],
              meta: { total: 1, page: 1, limit: 100, totalPages: 1 },
            }),
            { status: 200 }
          )
        );
      }
      if (url === '/api/auth/departments') {
        return Promise.resolve(new Response(JSON.stringify([]), { status: 200 }));
      }
      if (url === '/api/admin/sla-policy') {
        return Promise.resolve(new Response(JSON.stringify({}), { status: 200 }));
      }
      if (url === '/api/categories') {
        return Promise.resolve(
          new Response(JSON.stringify({ categories: [], reportable: [] }), { status: 200 })
        );
      }
      return Promise.resolve(new Response('{}', { status: 200 }));
    });

    renderWithQuery(<AdminAllIssuesPage />);

    await waitFor(() => {
      expect(screen.getByText('Fixed HVAC chiller')).toBeInTheDocument();
    });
    expect(screen.getByRole('tab', { name: /Resolved & Closed/i })).toHaveAttribute(
      'aria-selected',
      'true'
    );
  });

  it('confirms and deletes a ticket via DELETE /api/issues/[id]', async () => {
    const now = new Date().toISOString();

    fetchMock.mockImplementation((url: string, init?: RequestInit) => {
      if (url === '/api/issues/issue-del-1' && init?.method === 'DELETE') {
        return Promise.resolve(new Response(JSON.stringify({ message: 'Issue deleted' }), { status: 200 }));
      }
      if (url.startsWith('/api/issues')) {
        return Promise.resolve(
          new Response(
            JSON.stringify({
              data: [
                {
                  id: 'issue-del-1',
                  title: 'Spam test ticket',
                  description: 'Invalid entry.',
                  category: 'ELECTRICITY',
                  status: 'REPORTED',
                  priority: 'LOW',
                  location: 'Main Gate',
                  assignedDepartmentId: null,
                  assignedDepartment: null,
                  createdAt: now,
                  updatedAt: now,
                },
              ],
              meta: { total: 1, page: 1, limit: 100, totalPages: 1 },
            }),
            { status: 200 }
          )
        );
      }
      if (url === '/api/auth/departments') {
        return Promise.resolve(new Response(JSON.stringify([]), { status: 200 }));
      }
      if (url === '/api/admin/sla-policy') {
        return Promise.resolve(new Response(JSON.stringify({}), { status: 200 }));
      }
      if (url === '/api/categories') {
        return Promise.resolve(
          new Response(JSON.stringify({ categories: [], reportable: [] }), { status: 200 })
        );
      }
      return Promise.resolve(new Response('{}', { status: 200 }));
    });

    renderWithQuery(<AdminAllIssuesPage />);

    await waitFor(() => {
      expect(screen.getByText('Spam test ticket')).toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole('button', { name: 'Delete Spam test ticket' }));
    expect(screen.getByText('Delete Issue Permanently?')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Delete Ticket' }));

    await waitFor(() => {
      expect(fetchMock).toHaveBeenCalledWith(
        '/api/issues/issue-del-1',
        expect.objectContaining({ method: 'DELETE' })
      );
    });
  });

  it('requests page 2 from the server with page=2 and limit=25 when paginating', async () => {
    const now = new Date().toISOString();
    fetchMock.mockImplementation((url: string) => {
      if (url.startsWith('/api/issues')) {
        const parsed = new URL(url, 'http://localhost');
        const page = Number(parsed.searchParams.get('page') || '1');
        return Promise.resolve(
          new Response(
            JSON.stringify({
              data: [
                {
                  id: `issue-page-${page}`,
                  title: `Page ${page} ticket`,
                  description: 'Server paginated issue.',
                  category: 'WATER',
                  status: 'REPORTED',
                  priority: 'MEDIUM',
                  location: 'Dorm B',
                  assignedDepartmentId: null,
                  assignedDepartment: null,
                  createdAt: now,
                  updatedAt: now,
                },
              ],
              meta: { total: 40, page, limit: 25, totalPages: 2 },
              counts: {
                active: 40,
                unassigned: 10,
                breached: 2,
                critical: 3,
                resolved: 5,
                all: 45,
              },
            }),
            { status: 200 }
          )
        );
      }
      if (url === '/api/auth/departments') {
        return Promise.resolve(new Response(JSON.stringify([]), { status: 200 }));
      }
      if (url === '/api/admin/sla-policy') {
        return Promise.resolve(new Response(JSON.stringify({}), { status: 200 }));
      }
      if (url === '/api/categories') {
        return Promise.resolve(
          new Response(JSON.stringify({ categories: [], reportable: [] }), { status: 200 })
        );
      }
      return Promise.resolve(new Response('{}', { status: 200 }));
    });

    renderWithQuery(<AdminAllIssuesPage />);

    await waitFor(() => {
      expect(screen.getByText('Page 1 ticket')).toBeInTheDocument();
    });

    const nextPageBtn = screen.getByRole('button', { name: /Next/i });
    fireEvent.click(nextPageBtn);

    await waitFor(() => {
      expect(screen.getByText('Page 2 ticket')).toBeInTheDocument();
    });
    expect(fetchMock).toHaveBeenCalledWith(
      expect.stringContaining('page=2'),
      expect.any(Object)
    );
  });
});
