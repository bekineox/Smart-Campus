import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { CreateIssueLocationStep } from '@/features/issues/components/create/CreateIssueLocationStep';
import { MapPinInfo } from '@/features/issues/components/student-detail/MapPinInfo';
import { IssueMetadata } from '@/features/issues/components/detail/IssueMetadata';

vi.mock('@/features/issues/hooks/use-campus-assets', () => ({
  useCampusAssets: () => ({
    buildings: ['Main Library', 'Science Building'],
    assets: [
      {
        assetId: 'ASSET-LIB-3F-AC',
        building: 'Main Library',
        room: '3rd Floor',
        assetLabel: 'AC',
        category: 'ELECTRICITY',
        latitude: 9.0352,
        longitude: 38.7614,
      },
      {
        assetId: 'ASSET-SCI-204',
        building: 'Science Building',
        room: 'Lab 204',
        assetLabel: 'Projector',
        category: 'CLASSROOM',
        latitude: 9.0348,
        longitude: 38.7621,
      },
    ],
    isLoading: false,
    refetch: vi.fn(),
    setAssets: vi.fn(),
  }),
}));

describe('Interactive campus map picker & detail map pin views', () => {
  it('allows dropping a pin via landmark click, map surface click, and clearing in CreateIssueLocationStep', () => {
    const setLocation = vi.fn();
    const setLatitude = vi.fn();
    const setLongitude = vi.fn();

    const { rerender } = render(
      <CreateIssueLocationStep
        location=""
        setLocation={setLocation}
        latitude=""
        setLatitude={setLatitude}
        longitude=""
        setLongitude={setLongitude}
        priority="MEDIUM"
        setPriority={vi.fn()}
        useCurrentLocation={vi.fn()}
        isLocating={false}
      />
    );

    // Clicking a campus landmark sets its coordinates and fills empty location
    fireEvent.click(screen.getByRole('button', { name: 'Set GPS pin at Main Library' }));
    expect(setLatitude).toHaveBeenCalledWith('9.035200');
    expect(setLongitude).toHaveBeenCalledWith('38.761400');
    expect(setLocation).toHaveBeenCalledWith('Main Library, ');

    // Clicking the map surface computes coordinates from click position
    const surface = screen.getByTestId('campus-map-surface');
    vi.spyOn(surface, 'getBoundingClientRect').mockReturnValue({
      left: 0,
      top: 0,
      width: 200,
      height: 100,
      right: 200,
      bottom: 100,
      x: 0,
      y: 0,
      toJSON: () => ({}),
    });
    fireEvent.click(surface, { clientX: 100, clientY: 50 });
    expect(setLatitude).toHaveBeenCalledTimes(2);
    expect(setLongitude).toHaveBeenCalledTimes(2);

    // When coordinates are set, pin indicator, Clear button, and Google Maps link appear
    rerender(
      <CreateIssueLocationStep
        location="Main Library, 3rd Floor"
        setLocation={setLocation}
        latitude="9.035200"
        setLatitude={setLatitude}
        longitude="38.761400"
        setLongitude={setLongitude}
        priority="MEDIUM"
        setPriority={vi.fn()}
        useCurrentLocation={vi.fn()}
        isLocating={false}
      />
    );

    expect(screen.getByTestId('campus-map-active-pin')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Open map/i })).toHaveAttribute(
      'href',
      'https://www.google.com/maps?q=9.035200%2C38.761400'
    );

    fireEvent.click(screen.getByRole('button', { name: /Clear pin/i }));
    expect(setLatitude).toHaveBeenLastCalledWith('');
    expect(setLongitude).toHaveBeenLastCalledWith('');
  });

  it('renders MapPinInfo only when valid GPS coordinates exist', () => {
    const { container } = render(
      <MapPinInfo latitude={null} longitude={null} location="Main Library" />
    );
    expect(container).toBeEmptyDOMElement();

    render(
      <MapPinInfo
        latitude={9.0352}
        longitude={38.7614}
        location="Main Library · West Entrance"
      />
    );

    expect(screen.getByRole('region', { name: 'Issue map pin' })).toBeInTheDocument();
    expect(screen.getByTestId('campus-map-active-pin')).toBeInTheDocument();
    expect(screen.getAllByText('9.03520, 38.76140').length).toBeGreaterThanOrEqual(1);
    expect(screen.getByRole('link', { name: /Open in Google Maps/i })).toHaveAttribute(
      'href',
      'https://www.google.com/maps?q=9.0352%2C38.7614'
    );
  });

  it('displays GPS Pin and Google Maps link inside IssueMetadata when coordinates exist', () => {
    const now = new Date().toISOString();
    render(
      <IssueMetadata
        issue={{
          category: 'ENVIRONMENT',
          status: 'REPORTED',
          priority: 'HIGH',
          latitude: 9.0335,
          longitude: 38.763,
          author: { name: 'Student One' },
          assignedDepartment: null,
          assignedStaff: null,
          helpers: [],
          affectedStudentsCount: 5,
          impactLevel: 'MEDIUM',
          createdAt: now,
          updatedAt: now,
        }}
        permissions={{ canAssignDepartment: false, canAssignStaff: false }}
      />
    );

    expect(screen.getByText('GPS Pin')).toBeInTheDocument();
    expect(screen.getByText('9.03350, 38.76300')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Open map/i })).toHaveAttribute(
      'href',
      'https://www.google.com/maps?q=9.0335%2C38.763'
    );
  });
});
