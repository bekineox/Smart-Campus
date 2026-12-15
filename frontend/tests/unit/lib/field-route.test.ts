import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  buildBuildingFieldRoutes,
  getCategoryToolMeta,
  parseLocationHierarchy,
  selectRunSheetIssues,
  type RouteIssueInput,
} from '@/features/issues/utils/field-route';

describe('field-route utilities', () => {
  const MOCK_NOW = new Date('2026-11-27T12:00:00.000Z');

  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(MOCK_NOW);
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  describe('parseLocationHierarchy', () => {
    it('parses Building, Floor, and Room segments accurately', () => {
      const parsed = parseLocationHierarchy('Science Building, 2nd Floor, Lab 204');
      expect(parsed.building).toBe('Science Building');
      expect(parsed.floor).toBe('2nd Floor');
      expect(parsed.floorOrder).toBe(2);
      expect(parsed.room).toBe('Lab 204');
      expect(parsed.roomOrder).toBe(204);
      expect(parsed.floorRoomLabel).toBe('2nd Floor · Lab 204');
    });

    it('extracts asset tag and splits inline floor + wing descriptions', () => {
      const parsed = parseLocationHierarchy(
        'Dormitory Block A, 2nd Floor West Restrooms [ASSET-DORMA-2F]'
      );
      expect(parsed.building).toBe('Dormitory Block A');
      expect(parsed.floor).toBe('2nd Floor');
      expect(parsed.room).toBe('West Restrooms');
      expect(parsed.assetTag).toBe('ASSET-DORMA-2F');
    });

    it('preserves known building names containing slashes', () => {
      const parsed = parseLocationHierarchy('Campus Grounds / Gate, Main Walkway');
      expect(parsed.building).toBe('Campus Grounds / Gate');
      expect(parsed.room).toBe('Main Walkway');
    });

    it('falls back cleanly for empty locations', () => {
      const parsed = parseLocationHierarchy('   ');
      expect(parsed.building).toBe('Unspecified Building');
      expect(parsed.floor).toBeNull();
      expect(parsed.room).toBeNull();
      expect(parsed.floorRoomLabel).toBe('General Area');
    });
  });

  describe('buildBuildingFieldRoutes', () => {
    const makeIssue = (
      overrides: Partial<RouteIssueInput> & { id: string }
    ): RouteIssueInput => ({
      title: 'Test fault',
      category: 'ELECTRICITY',
      status: 'ASSIGNED',
      location: 'Main Library, 1st Floor, Room 101',
      description: 'Details',
      createdAt: '2026-11-27T11:00:00.000Z',
      updatedAt: '2026-11-27T11:00:00.000Z',
      priority: 'MEDIUM',
      ...overrides,
    });

    it('clusters tickets by building (case-insensitive) and orders buildings by SLA urgency', () => {
      const issues: RouteIssueInput[] = [
        makeIssue({
          id: 'low-lib',
          title: 'Bulb flicker',
          location: 'Main Library, 1st Floor, Lobby',
          priority: 'LOW',
          createdAt: '2026-11-27T11:00:00.000Z', // On track
        }),
        makeIssue({
          id: 'overdue-sci-3',
          title: 'Lab breaker tripped',
          location: 'Science Building, 3rd Floor, Lab 305',
          priority: 'CRITICAL',
          createdAt: '2026-11-27T01:00:00.000Z', // Overdue (>4h)
          latitude: 9.0348,
          longitude: 38.7621,
        }),
        makeIssue({
          id: 'sci-1',
          title: 'Water drip in hallway',
          category: 'WATER',
          location: 'science building, 1st Floor, Room 102',
          priority: 'MEDIUM',
          createdAt: '2026-11-27T10:00:00.000Z',
        }),
      ];

      const clusters = buildBuildingFieldRoutes(issues);

      expect(clusters).toHaveLength(2);
      // Science Building comes first because it has an overdue ticket
      expect(clusters[0].buildingName).toBe('Science Building');
      expect(clusters[0].totalCount).toBe(2);
      expect(clusters[0].overdueCount).toBe(1);
      expect(clusters[0].categories).toEqual(['WATER', 'ELECTRICITY']);
      expect(clusters[0].coordinates).toEqual({ latitude: 9.0348, longitude: 38.7621 });

      // Within Science Building, floors are ordered 1st -> 3rd
      expect(clusters[0].floors.map((f) => f.floorLabel)).toEqual([
        '1st Floor',
        '3rd Floor',
      ]);

      expect(clusters[1].buildingName).toBe('Main Library');
      expect(clusters[1].totalCount).toBe(1);
    });

    it('orders rooms numerically within the same floor', () => {
      const issues: RouteIssueInput[] = [
        makeIssue({
          id: 'r305',
          location: 'Main Library, 3rd Floor, Room 305',
        }),
        makeIssue({
          id: 'r301',
          location: 'Main Library, 3rd Floor, Room 301',
        }),
      ];

      const clusters = buildBuildingFieldRoutes(issues);
      expect(clusters[0].stops.map((s) => s.issue.id)).toEqual(['r301', 'r305']);
    });

    it('excludes resolved and rejected issues when activeOnly is true', () => {
      const issues: RouteIssueInput[] = [
        makeIssue({ id: 'active-1', status: 'IN_PROGRESS' }),
        makeIssue({ id: 'done-1', status: 'RESOLVED' }),
        makeIssue({ id: 'closed-1', status: 'REJECTED' }),
      ];

      const clusters = buildBuildingFieldRoutes(issues, { activeOnly: true });
      expect(clusters).toHaveLength(1);
      expect(clusters[0].stops.map((s) => s.issue.id)).toEqual(['active-1']);
    });
  });

  describe('selectRunSheetIssues & getCategoryToolMeta', () => {
    const baseIssues: RouteIssueInput[] = [
      {
        id: 'lead-job',
        title: 'Lead job',
        category: 'ELECTRICITY',
        status: 'ASSIGNED',
        location: 'Science Building, 2nd Floor',
        description: '',
        createdAt: '2026-11-27T09:00:00.000Z',
        updatedAt: '2026-11-27T09:00:00.000Z',
        priority: 'HIGH',
        assignedStaffId: 'tech-1',
      },
      {
        id: 'helper-job',
        title: 'Helper job',
        category: 'WATER',
        status: 'IN_PROGRESS',
        location: 'Dormitory Block A, 1st Floor',
        description: '',
        createdAt: '2026-11-27T09:00:00.000Z',
        updatedAt: '2026-11-27T09:00:00.000Z',
        priority: 'MEDIUM',
        assignedStaffId: 'tech-2',
        helpers: [{ userId: 'tech-1' }],
      },
      {
        id: 'other-tech-job',
        title: 'Other tech job',
        category: 'DORMITORY',
        status: 'ASSIGNED',
        location: 'Dormitory Block B, 1st Floor',
        description: '',
        createdAt: '2026-11-27T09:00:00.000Z',
        updatedAt: '2026-11-27T09:00:00.000Z',
        priority: 'LOW',
        assignedStaffId: 'tech-2',
      },
      {
        id: 'resolved-job',
        title: 'Resolved job',
        category: 'ELECTRICITY',
        status: 'RESOLVED',
        location: 'Science Building, 1st Floor',
        description: '',
        createdAt: '2026-11-27T09:00:00.000Z',
        updatedAt: '2026-11-27T09:00:00.000Z',
        priority: 'MEDIUM',
        assignedStaffId: 'tech-1',
      },
    ];

    it('filters active jobs assigned to technician as lead or helper when scope is mine', () => {
      const mine = selectRunSheetIssues(baseIssues, {
        currentUserId: 'tech-1',
        scope: 'mine',
      });
      expect(mine.map((i) => i.id)).toEqual(['lead-job', 'helper-job']);
    });

    it('returns all active jobs when scope is all', () => {
      const all = selectRunSheetIssues(baseIssues, {
        currentUserId: 'tech-1',
        scope: 'all',
      });
      expect(all.map((i) => i.id)).toEqual(['lead-job', 'helper-job', 'other-tech-job']);
    });

    it('returns field tool hints for categories', () => {
      expect(getCategoryToolMeta('ELECTRICITY').toolHint).toContain('Multimeter');
      expect(getCategoryToolMeta('WATER').label).toBe('Water');
    });
  });
});
