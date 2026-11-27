import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { StudentProgressTracker } from '@/features/issues/components/student-detail/StudentProgressTracker';
import { NeedsVerificationBanner } from '@/features/issues/components/student-detail/NeedsVerificationBanner';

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

describe('StudentProgressTracker & NeedsVerificationBanner', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('renders all 6 workflow stages, target SLA ETA, on-site badge, and paused blocker note', () => {
    const createdAt = new Date(Date.now() - 2 * 60 * 60 * 1000).toISOString();

    render(
      <StudentProgressTracker
        issue={{
          id: 'issue-1',
          status: 'IN_PROGRESS',
          priority: 'HIGH',
          createdAt,
          assignedDepartmentId: 'dept-1',
          assignedDepartment: { id: 'dept-1', name: 'Electrical' },
          assignedStaffId: 'staff-1',
          assignedStaff: {
            id: 'staff-1',
            name: 'Alex Tech',
            availability: 'ON_SITE',
          },
          blocker: {
            reason: 'WAITING_PARTS',
            label: 'Waiting for Spare Parts',
            etaNote: 'Breaker arrives Thu 2:00 PM',
            setAt: createdAt,
          },
        }}
      />
    );

    expect(screen.getByText('Reported')).toBeInTheDocument();
    expect(screen.getByText('Routed to Dept')).toBeInTheDocument();
    expect(screen.getByText('Technician Assigned')).toBeInTheDocument();
    expect(screen.getByText('Repair In Progress')).toBeInTheDocument();
    expect(screen.getByText('Ready for Your Verification')).toBeInTheDocument();
    expect(screen.getByText('Resolved')).toBeInTheDocument();

    expect(screen.getByText(/Target resolution within 1 day · Due/i)).toBeInTheDocument();
    expect(screen.getByText(/remaining · due/i)).toBeInTheDocument();
    expect(screen.getByText('Technician On Site')).toBeInTheDocument();
    expect(screen.getByText('Progress Paused')).toBeInTheDocument();
    expect(screen.getByText(/ETA: Breaker arrives Thu 2:00 PM/i)).toBeInTheDocument();
    expect(screen.getByRole('progressbar', { name: /Target resolution SLA progress/i })).toBeInTheDocument();
  });

  it('renders 1-tap Verify Fixed with star rating and Reopen Fix with preset reason', async () => {
    fetchMock.mockResolvedValue(
      new Response(JSON.stringify({ id: 'issue-10', status: 'RESOLVED' }), {
        status: 200,
      })
    );

    renderWithQuery(
      <NeedsVerificationBanner
        items={[
          {
            id: 'issue-10',
            title: 'Flickering hallway lights on 3rd floor',
            category: 'ELECTRICITY',
            location: 'Science Building, 3rd Floor',
            afterImageUrl: '/uploads/after.jpg',
            updatedAt: new Date().toISOString(),
            departmentName: 'Electrical',
          },
          {
            id: 'issue-11',
            title: 'Dorm sink still dripping',
            category: 'WATER',
            location: 'Dormitory Block A, Room 204',
            afterImageUrl: null,
            updatedAt: new Date().toISOString(),
            departmentName: 'Plumbing',
          },
        ]}
      />
    );

    expect(screen.getByText('Needs Your Verification (2)')).toBeInTheDocument();
    expect(screen.getByText('Proof attached')).toBeInTheDocument();

    // Pick 4 stars for first item and click 1-tap Verify Fixed
    const fourStarButtons = screen.getAllByRole('button', { name: 'Rate 4 out of 5 stars' });
    fireEvent.click(fourStarButtons[0]);
    fireEvent.click(screen.getByRole('button', { name: /Verify Fixed \(4★\)/i }));

    await waitFor(() => {
      expect(fetchMock).toHaveBeenCalledWith(
        '/api/issues/issue-10/verify',
        expect.objectContaining({
          method: 'POST',
          body: JSON.stringify({ resolved: true, rating: 4 }),
        })
      );
    });

    // Open Reopen flow for the second item and submit with quick preset
    const reopenButtons = screen.getAllByRole('button', { name: /Reopen Fix/i });
    fireEvent.click(reopenButtons[reopenButtons.length - 1]);
    fireEvent.click(screen.getByRole('button', { name: 'Still broken' }));
    fireEvent.click(screen.getByRole('button', { name: /Confirm Reopen/i }));

    await waitFor(() => {
      expect(fetchMock).toHaveBeenCalledWith(
        '/api/issues/issue-11/verify',
        expect.objectContaining({
          method: 'POST',
          body: JSON.stringify({ resolved: false, reason: 'Still broken' }),
        })
      );
    });
  });
});
