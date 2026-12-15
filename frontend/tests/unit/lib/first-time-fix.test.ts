import { describe, expect, it } from 'vitest';
import {
  computeFirstTimeFixMetrics,
  extractLegacyVerificationFailureReason,
} from '@/features/departments/utils/first-time-fix';

describe('first-time-fix utilities', () => {
  it('extracts legacy verification failure reason from description', () => {
    expect(
      extractLegacyVerificationFailureReason(
        'Sink leak\n\n❌ Verification Failed: Still dripping under cabinet'
      )
    ).toBe('Still dripping under cabinet');
    expect(extractLegacyVerificationFailureReason('Normal description')).toBeNull();
  });

  it('computes First-Time-Fix Rate across 1st-try verified and disputed fixes', () => {
    const metrics = computeFirstTimeFixMetrics(
      [
        {
          id: 'i-1',
          title: 'Bulb replaced',
          location: 'Main Library, 1st Floor',
          status: 'RESOLVED',
          description: 'Light out',
          assignedStaff: { id: 't1', name: 'Alex Tech' },
          updatedAt: '2026-11-27T10:00:00.000Z',
        },
        {
          id: 'i-2',
          title: 'Pipe joint fixed',
          location: 'Dorm A, 2nd Floor',
          status: 'RESOLVED',
          description: 'Leak fixed',
          assignedStaff: { id: 't1', name: 'Alex Tech' },
          updatedAt: '2026-11-27T11:00:00.000Z',
        },
        {
          id: 'i-3',
          title: 'AC still warm',
          location: 'Science Building, Lab 204',
          status: 'IN_PROGRESS',
          description: 'Cooling failure',
          assignedStaff: { id: 't2', name: 'Sam Tech' },
          updatedAt: '2026-11-27T12:00:00.000Z',
        },
        {
          id: 'i-4',
          title: 'Door latch loose',
          location: 'Dorm B, Room 102',
          status: 'RESOLVED',
          description: 'Door latch\n\n❌ Verification Failed: Latch sticks again',
          assignedStaff: { id: 't2', name: 'Sam Tech' },
          updatedAt: '2026-11-27T09:00:00.000Z',
        },
      ],
      [
        {
          targetId: 'i-3',
          createdAt: '2026-11-27T12:00:00.000Z',
          metadata: { reason: 'Warm air blowing after 10 mins' },
        },
        {
          targetId: 'i-3',
          createdAt: '2026-11-27T11:30:00.000Z',
          metadata: { reason: 'Initial check' },
        },
      ]
    );

    expect(metrics.verifiedFirstTryCount).toBe(2);
    expect(metrics.disputedIssuesCount).toBe(2);
    expect(metrics.totalDisputeEvents).toBe(3);
    expect(metrics.currentlyReopenedCount).toBe(1);
    expect(metrics.evaluatedCount).toBe(4);
    expect(metrics.firstTimeFixRate).toBe(50);

    expect(metrics.recentDisputed.map((d) => d.id)).toEqual(['i-3', 'i-4']);
    expect(metrics.recentDisputed[0]).toMatchObject({
      disputeCount: 2,
      lastDisputeReason: 'Warm air blowing after 10 mins',
      technicianName: 'Sam Tech',
    });
    expect(metrics.recentDisputed[1].lastDisputeReason).toBe('Latch sticks again');
  });

  it('returns null rate when no completed or disputed verifications exist', () => {
    const metrics = computeFirstTimeFixMetrics([
      {
        id: 'open-1',
        title: 'New report',
        location: 'Gate 3',
        status: 'ASSIGNED',
        updatedAt: '2026-11-27T10:00:00.000Z',
      },
    ]);

    expect(metrics.firstTimeFixRate).toBeNull();
    expect(metrics.evaluatedCount).toBe(0);
    expect(metrics.recentDisputed).toEqual([]);
  });
});
