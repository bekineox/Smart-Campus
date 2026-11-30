import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { DueSoonRescueWidget } from '@/features/departments/components/DueSoonRescueWidget';
import { FirstTimeFixCard } from '@/features/departments/components/analytics/FirstTimeFixCard';
import { PerformanceMetrics } from '@/features/departments/components/analytics/PerformanceMetrics';
import { OperationalAdvisory } from '@/features/departments/components/analytics/OperationalAdvisory';
import { TechnicianScoreboard } from '@/features/departments/components/analytics/TechnicianScoreboard';
import type { StaffWorkloadMember } from '@/features/departments/utils/staff-workload';
import type { AnalyticsData } from '@/features/departments/types';

const MOCK_NOW = new Date('2026-11-27T12:00:00.000Z');

const staffMembers: StaffWorkloadMember[] = [
  {
    id: 'tech-1',
    name: 'Alex Tech',
    email: 'alex@university.edu',
    availability: 'AVAILABLE',
    specialty: 'Electrical',
    activeCount: 4,
    overdueCount: 1,
    loadLevel: 'moderate',
  },
  {
    id: 'tech-2',
    name: 'Sam Tech',
    email: 'sam@university.edu',
    availability: 'AVAILABLE',
    specialty: 'General',
    activeCount: 1,
    overdueCount: 0,
    loadLevel: 'available',
  },
];

describe('Due-Soon SLA Rescue & First-Time-Fix components', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(MOCK_NOW);
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('DueSoonRescueWidget surfaces final-25% SLA tickets and supports 1-click Reassign and Add Helper', () => {
    const onReassignLead = vi.fn();
    const onAddHelper = vi.fn();

    render(
      <DueSoonRescueWidget
        issues={[
          {
            id: 'due-soon-1',
            title: 'Lab 204 breaker overheating',
            category: 'ELECTRICITY',
            status: 'IN_PROGRESS',
            priority: 'CRITICAL', // 4h SLA -> created 3.5h ago is final 25% (due-soon)
            location: 'Science Building, 2nd Floor, Lab 204',
            description: 'Overheating panel',
            createdAt: new Date(MOCK_NOW.getTime() - 3.5 * 60 * 60 * 1000).toISOString(),
            updatedAt: MOCK_NOW.toISOString(),
            assignedStaffId: 'tech-1',
            assignedStaff: { id: 'tech-1', name: 'Alex Tech' },
            helpers: [],
          },
          {
            id: 'on-track-1',
            title: 'Room 101 hinge squeak',
            category: 'CLASSROOM',
            status: 'ASSIGNED',
            priority: 'LOW', // 168h SLA -> created 1h ago is on-track
            location: 'Main Library, 1st Floor',
            description: 'Minor squeak',
            createdAt: new Date(MOCK_NOW.getTime() - 1 * 60 * 60 * 1000).toISOString(),
            updatedAt: MOCK_NOW.toISOString(),
            assignedStaffId: 'tech-1',
            assignedStaff: { id: 'tech-1', name: 'Alex Tech' },
          },
        ]}
        staffMembers={staffMembers}
        onReassignLead={onReassignLead}
        onAddHelper={onAddHelper}
      />
    );

    expect(screen.getByText('Lab 204 breaker overheating')).toBeInTheDocument();
    expect(screen.queryByText('Room 101 hinge squeak')).not.toBeInTheDocument();
    expect(screen.getByText('1 at risk')).toBeInTheDocument();

    // 1-click Reassign to least busy teammate (Sam Tech)
    fireEvent.click(screen.getByRole('button', { name: /Reassign to Sam/i }));
    expect(onReassignLead).toHaveBeenCalledWith('due-soon-1', 'tech-2');

    // 1-click Add Helper Crew
    fireEvent.click(screen.getByRole('button', { name: /Add Helper Crew/i }));
    fireEvent.click(screen.getByRole('button', { name: /Sam Tech \(1\)/i }));
    expect(onAddHelper).toHaveBeenCalledWith('due-soon-1', ['tech-2']);
  });

  it('FirstTimeFixCard, PerformanceMetrics, and TechnicianScoreboard render FTF & disputed metrics', () => {
    const analytics: AnalyticsData = {
      openIssues: 5,
      resolvedIssues: 10,
      averageResolutionTimeMs: 4 * 60 * 60 * 1000,
      overdueIssues: 1,
      dueSoonIssues: 2,
      studentSatisfaction: 92,
      averageRating: 4.6,
      ratingsCount: 8,
      firstTimeFix: {
        firstTimeFixRate: 80,
        verifiedFirstTryCount: 8,
        disputedIssuesCount: 2,
        totalDisputeEvents: 2,
        currentlyReopenedCount: 1,
        evaluatedCount: 10,
        recentDisputed: [
          {
            id: 'disp-1',
            title: 'Restroom faucet still leaking',
            location: 'Dormitory Block A, 2nd Floor',
            status: 'IN_PROGRESS',
            technicianName: 'Alex Tech',
            disputeCount: 1,
            lastDisputeReason: 'Drip returned after 1 hour',
            updatedAt: MOCK_NOW.toISOString(),
          },
        ],
      },
      scoreboard: [
        {
          id: 'tech-1',
          name: 'Alex Tech',
          resolvedCount: 6,
          averageRating: 4.5,
          ratingsCount: 5,
          firstTimeFixRate: 83,
          disputedCount: 1,
        },
      ],
    };

    render(
      <div>
        <PerformanceMetrics data={analytics} />
        <FirstTimeFixCard metrics={analytics.firstTimeFix} />
        <TechnicianScoreboard data={analytics} isManager={true} />
      </div>
    );

    expect(screen.getAllByText('80%').length).toBeGreaterThanOrEqual(2);
    expect(screen.getByText('Restroom faucet still leaking')).toBeInTheDocument();
    expect(screen.getByText(/Drip returned after 1 hour/)).toBeInTheDocument();
    expect(screen.getByText('83%')).toBeInTheDocument();
    expect(screen.getByText('1 disputed')).toBeInTheDocument();
  });

  it('PerformanceMetrics and OperationalAdvisory display personal scope labels for technicians', () => {
    const personalAnalytics: AnalyticsData = {
      scope: 'personal',
      openIssues: 2,
      resolvedIssues: 4,
      averageResolutionTimeMs: 3 * 60 * 60 * 1000,
      overdueIssues: 0,
      dueSoonIssues: 1,
      studentSatisfaction: 90,
      averageRating: 4.5,
      ratingsCount: 4,
      scoreboard: [],
    };

    render(
      <div>
        <PerformanceMetrics data={personalAnalytics} scope="personal" />
        <OperationalAdvisory data={personalAnalytics} hasIssues={true} scope="personal" />
      </div>
    );

    expect(screen.getByText('My Open Issues')).toBeInTheDocument();
    expect(screen.getByText('My Resolved')).toBeInTheDocument();
    expect(screen.getByText('Workload Advisory')).toBeInTheDocument();
    expect(screen.getByText('Personal Workload Advice')).toBeInTheDocument();
    expect(screen.getByText(/prioritize them in your queue/i)).toBeInTheDocument();
  });
});
