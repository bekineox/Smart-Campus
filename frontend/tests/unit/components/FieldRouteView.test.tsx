import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import {
  DepartmentQueueView,
  QueueViewToggle,
  type QueueIssueItem,
} from '@/features/issues/components/department-queue-view';
import { FieldRouteView } from '@/features/issues/components/FieldRouteView';
import {
  ShiftRunSheetModal,
  ShiftRunSheetPrintView,
} from '@/features/issues/components/ShiftRunSheet';
import { DashboardFieldRouteCard } from '@/features/issues/components/DashboardFieldRouteCard';

const sampleIssues: QueueIssueItem[] = [
  {
    id: '11111111-1111-1111-1111-111111111101',
    title: 'Breaker tripped in Lab 204',
    category: 'ELECTRICITY',
    status: 'ASSIGNED',
    priority: 'CRITICAL',
    location: 'Science Building, 2nd Floor, Lab 204',
    description: 'Complete outage in lab bay.',
    createdAt: new Date(Date.now() - 6 * 60 * 60 * 1000).toISOString(), // Overdue (CRITICAL=4h)
    updatedAt: new Date(Date.now() - 2 * 60 * 60 * 1000).toISOString(),
    assignedStaffId: 'tech-1',
    assignedStaff: { id: 'tech-1', name: 'Alex Tech' },
  },
  {
    id: '11111111-1111-1111-1111-111111111102',
    title: 'Ceiling light flickering in Room 105',
    category: 'ELECTRICITY',
    status: 'IN_PROGRESS',
    priority: 'MEDIUM',
    location: 'Science Building, 1st Floor, Room 105',
    description: 'Flickering fluorescent.',
    createdAt: new Date(Date.now() - 2 * 60 * 60 * 1000).toISOString(),
    updatedAt: new Date(Date.now() - 1 * 60 * 60 * 1000).toISOString(),
    assignedStaffId: 'tech-1',
    assignedStaff: { id: 'tech-1', name: 'Alex Tech' },
  },
  {
    id: '11111111-1111-1111-1111-111111111103',
    title: 'Leaking sink pipe',
    category: 'WATER',
    status: 'ASSIGNED',
    priority: 'HIGH',
    location: 'Main Library, 3rd Floor, West Restroom',
    description: 'Steady drip under sink.',
    createdAt: new Date(Date.now() - 3 * 60 * 60 * 1000).toISOString(),
    updatedAt: new Date(Date.now() - 1 * 60 * 60 * 1000).toISOString(),
    assignedStaffId: 'tech-1',
    assignedStaff: { id: 'tech-1', name: 'Alex Tech' },
  },
];

describe('Building-Grouped Field Route components', () => {
  it('QueueViewToggle exposes List, Cards, and By Building options', () => {
    const onChange = vi.fn();
    render(<QueueViewToggle value="table" onChange={onChange} />);

    const routeBtn = screen.getByRole('button', { name: /By Building/i });
    expect(routeBtn).toHaveAttribute('aria-pressed', 'false');

    fireEvent.click(routeBtn);
    expect(onChange).toHaveBeenCalledWith('route');
  });

  it('FieldRouteView groups tickets by Building -> Floor / Room and supports 1-tap Start and Inspect', () => {
    const onStartWork = vi.fn();
    const onOpenRunSheet = vi.fn();

    render(
      <FieldRouteView
        issues={sampleIssues}
        getHref={(id) => `/department/issues/${id}`}
        currentUserId="tech-1"
        onStartWork={onStartWork}
        onOpenRunSheet={onOpenRunSheet}
      />
    );

    expect(screen.getByText('Science Building')).toBeInTheDocument();
    expect(screen.getByText('Main Library')).toBeInTheDocument();
    expect(screen.getByText('1st Floor')).toBeInTheDocument();
    expect(screen.getByText('2nd Floor')).toBeInTheDocument();
    expect(screen.getByText('Lab 204')).toBeInTheDocument();
    expect(screen.getByText('Room 105')).toBeInTheDocument();

    // 1-tap Start buttons exist for ASSIGNED issues (2 of 3 sample issues)
    const startButtons = screen.getAllByRole('button', { name: /^Start$/i });
    expect(startButtons).toHaveLength(2);
    fireEvent.click(startButtons[0]);
    expect(onStartWork).toHaveBeenCalled();

    // Inspect links point to the issue detail pages
    const inspectLinks = screen.getAllByRole('link', { name: /Inspect/i });
    expect(inspectLinks).toHaveLength(3);
    expect(inspectLinks[0]).toHaveAttribute(
      'href',
      expect.stringContaining('/department/issues/')
    );

    // Run sheet button triggers callback
    fireEvent.click(screen.getByRole('button', { name: /My Shift Run Sheet/i }));
    expect(onOpenRunSheet).toHaveBeenCalledTimes(1);
  });

  it('DepartmentQueueView renders FieldRouteView when viewMode is route', () => {
    render(
      <DepartmentQueueView
        issues={sampleIssues}
        viewMode="route"
        isLoading={false}
        getHref={(id) => `/department/issues/${id}`}
        emptyTitle="Empty"
        emptyDescription="No issues"
        emptyAction={<button type="button">Reset filters</button>}
      />
    );

    expect(screen.getByText('2 Buildings')).toBeInTheDocument();
    expect(screen.getByText('Science Building')).toBeInTheDocument();
  });

  it('ShiftRunSheetModal displays technician jobs grouped by building with SLA due times and checkoff', () => {
    const printSpy = vi.spyOn(window, 'print').mockImplementation(() => {});

    render(
      <ShiftRunSheetModal
        open={true}
        onOpenChange={() => {}}
        issues={sampleIssues}
        technicianName="Alex Tech"
        departmentName="Electricity"
        currentUserId="tech-1"
        getHref={(id) => `/department/issues/${id}`}
      />
    );

    expect(screen.getByText('My Shift Run Sheet')).toBeInTheDocument();
    expect(screen.getByText(/Alex Tech · Electricity/)).toBeInTheDocument();
    expect(screen.getByText('0/3 checked')).toBeInTheDocument();

    const checkboxes = screen.getAllByRole('checkbox');
    fireEvent.click(checkboxes[0]);
    expect(screen.getByText('1/3 checked')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Print Sheet/i }));
    expect(printSpy).toHaveBeenCalledTimes(1);
    printSpy.mockRestore();
  });

  it('ShiftRunSheetPrintView renders printable summary grouped by building', () => {
    render(
      <ShiftRunSheetPrintView
        issues={sampleIssues}
        technicianName="Alex Tech"
        departmentName="Electricity"
        currentUserId="tech-1"
      />
    );

    expect(
      screen.getByText('Daily Field Route — Alex Tech')
    ).toBeInTheDocument();
    expect(screen.getByText('Science Building')).toBeInTheDocument();
    expect(screen.getByText('Main Library')).toBeInTheDocument();
    expect(screen.getByText('Technician Signature')).toBeInTheDocument();
  });

  it('DashboardFieldRouteCard clusters active stops and links to Route View', () => {
    const onStartWork = vi.fn();
    render(
      <DashboardFieldRouteCard
        issues={sampleIssues}
        currentUserId="tech-1"
        onStartWork={onStartWork}
        onOpenRunSheet={vi.fn()}
      />
    );

    expect(screen.getByText('Daily Field Route')).toBeInTheDocument();
    expect(screen.getByText('2 buildings · 3 stops')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Route View/i })).toHaveAttribute(
      'href',
      '/department/issues?view=route'
    );
  });
});
