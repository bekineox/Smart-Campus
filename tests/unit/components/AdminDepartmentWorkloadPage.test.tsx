import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import AdminDepartmentWorkloadPage from '@/app/(portal)/admin/departments/[id]/page';

const fetchMock = vi.fn();
const pushMock = vi.fn();

vi.mock('next/navigation', () => ({
  useParams: () => ({ id: 'dept-dorm' }),
  useRouter: () => ({ push: pushMock }),
}));

vi.mock('@/lib/api', () => ({
  fetchWithAuth: (...args: unknown[]) => fetchMock(...args),
}));

vi.mock('@/components/layout/topbar', () => ({
  default: ({ title }: { title?: string }) => <div data-testid="topbar">{title}</div>,
}));

vi.mock('@/components/providers/toast-provider', () => ({
  useToast: () => ({
    success: vi.fn(),
    error: vi.fn(),
    info: vi.fn(),
  }),
}));

function renderWithQuery(ui: React.ReactNode) {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return render(<QueryClientProvider client={client}>{ui}</QueryClientProvider>);
}

describe('AdminDepartmentWorkloadPage', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('renders department workload KPIs, staff breakdown, ticket queue tabs, and direct technician assignment', async () => {
    const workloadPayload = {
      department: {
        id: 'dept-dorm',
        name: 'Dormitory',
        isOperational: true,
      },
      summary: {
        totalIssues: 3,
        openIssues: 2,
        resolvedIssues: 1,
        unassignedIssues: 1,
        overdueCount: 1,
        dueSoonCount: 0,
        slaComplianceRate: 67,
        avgResolutionHours: 14.5,
        staffCount: 1,
        activeStaffCount: 1,
      },
      staffWorkload: [
        {
          id: 'staff-1',
          name: 'Alex Dorm Tech',
          email: 'alex@university.edu',
          isManager: true,
          isActive: true,
          availability: 'AVAILABLE',
          specialty: 'Locks & Doors',
          activeCount: 1,
          overdueCount: 0,
          resolvedCount: 1,
          loadLevel: 'available',
        },
      ],
      routingRules: [{ category: 'DORMITORY', autoAssign: true }],
      issues: [
        {
          id: 'issue-1',
          title: 'Broken hall door latch',
          category: 'DORMITORY',
          status: 'ASSIGNED',
          priority: 'HIGH',
          location: 'Dormitory Block A, Floor 2',
          assignedStaffId: null,
          assignedStaff: null,
          author: { id: 'stu-1', name: 'Alice' },
          affectedStudentsCount: 12,
          rating: null,
          createdAt: new Date(Date.now() - 36 * 60 * 60 * 1000).toISOString(),
          updatedAt: new Date().toISOString(),
          sla: {
            state: 'overdue',
            statusText: 'SLA overdue',
            detailText: 'Target resolution time passed 12h ago',
            dueLabel: 'Nov 27, 10:00 AM',
            targetLabel: '1 day',
            progressPercent: 100,
          },
          blocker: null,
        },
        {
          id: 'issue-2',
          title: 'Dorm window handle loose',
          category: 'DORMITORY',
          status: 'IN_PROGRESS',
          priority: 'MEDIUM',
          location: 'Dormitory Block B, Room 105',
          assignedStaffId: 'staff-1',
          assignedStaff: { id: 'staff-1', name: 'Alex Dorm Tech' },
          author: { id: 'stu-2', name: 'Bob' },
          affectedStudentsCount: 2,
          rating: null,
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
          sla: {
            state: 'on-track',
            statusText: 'On track',
            detailText: '3 days remaining',
            dueLabel: 'Dec 1, 10:00 AM',
            targetLabel: '3 days',
            progressPercent: 10,
          },
          blocker: null,
        },
      ],
    };

    fetchMock.mockImplementation((url: string, init?: RequestInit) => {
      if (url === '/api/users/departments/dept-dorm' && (!init || init.method === undefined || init.method === 'GET')) {
        return Promise.resolve(new Response(JSON.stringify(workloadPayload), { status: 200 }));
      }
      if (url === '/api/categories') {
        return Promise.resolve(
          new Response(JSON.stringify({ categories: [], reportable: [] }), { status: 200 })
        );
      }
      if (url === '/api/issues/issue-1' && init?.method === 'PATCH') {
        return Promise.resolve(new Response(JSON.stringify({ id: 'issue-1' }), { status: 200 }));
      }
      return Promise.resolve(new Response('{}', { status: 200 }));
    });

    renderWithQuery(<AdminDepartmentWorkloadPage />);

    await waitFor(() => {
      expect(screen.getByRole('heading', { name: 'Dormitory' })).toBeInTheDocument();
    });

    expect(screen.getByText('Broken hall door latch')).toBeInTheDocument();
    expect(screen.getByText('Alex Dorm Tech')).toBeInTheDocument();
    expect(screen.getByText('67%')).toBeInTheDocument();

    // Filter tab Unassigned shows only issue-1
    fireEvent.click(screen.getByRole('tab', { name: /Unassigned/i }));
    expect(screen.getByText('Broken hall door latch')).toBeInTheDocument();
    expect(screen.queryByText('Dorm window handle loose')).not.toBeInTheDocument();

    // Assign technician directly from queue dropdown
    const select = screen.getByLabelText('Assign technician for Broken hall door latch');
    fireEvent.change(select, { target: { value: 'staff-1' } });

    await waitFor(() => {
      expect(fetchMock).toHaveBeenCalledWith(
        '/api/issues/issue-1',
        expect.objectContaining({
          method: 'PATCH',
          body: JSON.stringify({ assignedStaffId: 'staff-1' }),
        })
      );
    });
  });
});
