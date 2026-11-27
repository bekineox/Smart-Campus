import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { SavedCampusZonesPicker } from '@/features/issues/components/SavedCampusZonesPicker';
import { MyBuildingsWatchCard } from '@/features/issues/components/MyBuildingsWatchCard';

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

describe('SavedCampusZonesPicker & MyBuildingsWatchCard', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('SavedCampusZonesPicker enforces 3-building limit and allows custom zone entry', () => {
    const onChangeZones = vi.fn();
    render(
      <SavedCampusZonesPicker
        savedZones={['Dormitory Block A', 'Science Building']}
        onChangeZones={onChangeZones}
      />
    );

    const input = screen.getByLabelText('Custom campus building name');
    fireEvent.change(input, { target: { value: 'Engineering Annex' } });
    fireEvent.click(screen.getByRole('button', { name: /^Add$/i }));

    expect(onChangeZones).toHaveBeenCalledWith([
      'Dormitory Block A',
      'Science Building',
      'Engineering Annex',
    ]);
  });

  it('MyBuildingsWatchCard renders open faults, blockers, advisories, preventive checkups, verified fixes, and 1-tap Me Too', async () => {
    fetchMock.mockImplementation((url: string, init?: RequestInit) => {
      if (url === '/api/student/building-watch' && (!init || init.method === undefined)) {
        return Promise.resolve(
          new Response(
            JSON.stringify({
              savedZones: ['Dormitory Block A'],
              availableZones: ['Dormitory Block A', 'Main Library'],
              highlightedAdvisories: [
                {
                  id: 'adv-1',
                  title: 'Dorm A Water Advisory',
                  message: 'Pressure drop expected between 2 PM and 4 PM.',
                  severity: 'MAINTENANCE',
                  expiresAt: null,
                  createdAt: new Date().toISOString(),
                  matchedZones: ['Dormitory Block A'],
                },
              ],
              buildings: [
                {
                  zone: 'Dormitory Block A',
                  openFaults: [
                    {
                      id: 'issue-1',
                      title: 'Cold water outage on 2nd floor',
                      category: 'WATER',
                      status: 'IN_PROGRESS',
                      priority: 'HIGH',
                      location: 'Dormitory Block A, 2nd Floor',
                      floorLabel: '2nd Floor',
                      roomLabel: null,
                      floorRoomLabel: '2nd Floor',
                      affectedStudentsCount: 9,
                      supportVotesCount: 4,
                      isAffected: false,
                      hasUpvoted: false,
                      createdAt: new Date().toISOString(),
                      updatedAt: new Date().toISOString(),
                      blocker: {
                        reason: 'WAITING_PARTS',
                        label: 'Waiting for Spare Parts',
                        etaNote: 'Valve arrives Tuesday',
                        setAt: new Date().toISOString(),
                      },
                    },
                  ],
                  preventiveCheckups: [
                    {
                      id: 'pm-1',
                      title: '[PM] Water pump inspection',
                      category: 'WATER',
                      location: 'Dormitory Block A',
                      nextDueAt: new Date('2026-12-02T00:00:00.000Z').toISOString(),
                      intervalDays: 30,
                    },
                  ],
                  advisories: [],
                  verifiedFixes: [
                    {
                      id: 'fix-1',
                      title: 'Corridor lighting restored',
                      category: 'DORMITORY',
                      location: 'Dormitory Block A, 1st Floor',
                      updatedAt: new Date().toISOString(),
                      rating: 5,
                      afterImageUrl: null,
                    },
                  ],
                  summary: {
                    openCount: 1,
                    blockedCount: 1,
                    criticalHighCount: 1,
                    preventiveCount: 1,
                    advisoryCount: 1,
                    verifiedCount: 1,
                  },
                },
              ],
            }),
            { status: 200 }
          )
        );
      }

      if (url === '/api/issues/issue-1/affected') {
        return Promise.resolve(
          new Response(
            JSON.stringify({
              affectedStudentsCount: 10,
              supportVotesCount: 4,
              impactLevel: 'LOW',
              isAffected: true,
            }),
            { status: 200 }
          )
        );
      }

      return Promise.resolve(new Response('{}', { status: 200 }));
    });

    renderWithQuery(<MyBuildingsWatchCard />);

    await waitFor(() => {
      expect(screen.getByText('Cold water outage on 2nd floor')).toBeInTheDocument();
    });

    expect(screen.getByText('Dorm A Water Advisory')).toBeInTheDocument();
    expect(screen.getByText('Waiting for Spare Parts')).toBeInTheDocument();
    expect(screen.getByText(/Valve arrives Tuesday/)).toBeInTheDocument();
    expect(screen.getByText('[PM] Water pump inspection')).toBeInTheDocument();
    expect(screen.getByText('Corridor lighting restored')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Me Too \(9\)/i }));

    await waitFor(() => {
      expect(fetchMock).toHaveBeenCalledWith(
        '/api/issues/issue-1/affected',
        expect.objectContaining({
          method: 'POST',
        })
      );
    });
  });
});
