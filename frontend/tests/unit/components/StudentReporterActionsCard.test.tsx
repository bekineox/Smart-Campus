import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { StudentReporterActionsCard } from '@/features/issues/components/student-detail/StudentReporterActionsCard';

const fetchMock = vi.fn();

vi.mock('@/lib/api', () => ({
  fetchWithAuth: (...args: unknown[]) => fetchMock(...args),
}));

function renderWithQuery(ui: React.ReactNode) {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return render(<QueryClientProvider client={client}>{ui}</QueryClientProvider>);
}

const REPORTED_ISSUE = {
  id: 'issue-1',
  title: 'Dorm A Hallway Light Out',
  description: 'Third floor corridor bulb is completely dark at night.',
  category: 'ELECTRICAL',
  location: 'Dormitory Block A · Floor 3',
  priority: 'MEDIUM',
  status: 'REPORTED',
  authorId: 'stu-1',
};

describe('StudentReporterActionsCard', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    fetchMock.mockImplementation((url: string, init?: RequestInit) => {
      if (url === '/api/categories') {
        return Promise.resolve(
          new Response(
            JSON.stringify({
              categories: [{ value: 'ELECTRICAL', label: 'Electrical', emoji: '⚡' }],
              reportable: [{ value: 'ELECTRICAL', label: 'Electrical', emoji: '⚡' }],
            }),
            { status: 200 }
          )
        );
      }
      if (url === '/api/issues/issue-1' && init?.method === 'PATCH') {
        return Promise.resolve(
          new Response(JSON.stringify({ ...REPORTED_ISSUE, title: 'Fixed Hallway Light Title' }), {
            status: 200,
          })
        );
      }
      if (url === '/api/issues/issue-1' && init?.method === 'DELETE') {
        return Promise.resolve(
          new Response(JSON.stringify({ message: 'Issue withdrawn successfully' }), { status: 200 })
        );
      }
      return Promise.resolve(new Response('{}', { status: 200 }));
    });
  });

  it('does not render for non-author viewers or non-REPORTED issues', () => {
    const { container: otherContainer } = renderWithQuery(
      <StudentReporterActionsCard issue={REPORTED_ISSUE} currentUserId="stu-other" />
    );
    expect(otherContainer).toBeEmptyDOMElement();

    const { container: assignedContainer } = renderWithQuery(
      <StudentReporterActionsCard
        issue={{ ...REPORTED_ISSUE, status: 'ASSIGNED' }}
        currentUserId="stu-1"
      />
    );
    expect(assignedContainer).toBeEmptyDOMElement();
  });

  it('edits and saves updated report details via PATCH /api/issues/[id]', async () => {
    const onUpdated = vi.fn();
    renderWithQuery(
      <StudentReporterActionsCard
        issue={REPORTED_ISSUE}
        currentUserId="stu-1"
        token="tok-1"
        onUpdated={onUpdated}
      />
    );

    fireEvent.click(screen.getByRole('button', { name: /Edit Report/i }));

    const titleInput = screen.getByLabelText('Title');
    fireEvent.change(titleInput, { target: { value: 'Fixed Hallway Light Title' } });

    const locationInput = screen.getByLabelText('Location');
    fireEvent.change(locationInput, { target: { value: 'Dormitory Block A · Floor 2' } });

    fireEvent.click(screen.getByRole('button', { name: /Save Changes/i }));

    await waitFor(() => {
      expect(fetchMock).toHaveBeenCalledWith(
        '/api/issues/issue-1',
        expect.objectContaining({
          method: 'PATCH',
          body: JSON.stringify({
            title: 'Fixed Hallway Light Title',
            description: REPORTED_ISSUE.description,
            category: 'ELECTRICAL',
            location: 'Dormitory Block A · Floor 2',
            priority: 'MEDIUM',
          }),
        })
      );
      expect(onUpdated).toHaveBeenCalled();
    });
  });

  it('confirms and withdraws report via DELETE /api/issues/[id]', async () => {
    const onWithdrawn = vi.fn();
    renderWithQuery(
      <StudentReporterActionsCard
        issue={REPORTED_ISSUE}
        currentUserId="stu-1"
        token="tok-1"
        onWithdrawn={onWithdrawn}
      />
    );

    fireEvent.click(screen.getByRole('button', { name: /Withdraw Report/i }));
    fireEvent.change(screen.getByLabelText(/Reason/i), {
      target: { value: 'Fixed already' },
    });
    fireEvent.click(screen.getByRole('button', { name: /Confirm Withdraw/i }));

    await waitFor(() => {
      expect(fetchMock).toHaveBeenCalledWith(
        '/api/issues/issue-1',
        expect.objectContaining({
          method: 'DELETE',
          body: JSON.stringify({ reason: 'Fixed already' }),
        })
      );
      expect(onWithdrawn).toHaveBeenCalled();
    });
  });
});
