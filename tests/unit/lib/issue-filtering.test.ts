import { describe, it, expect } from 'vitest';
import { filterIssues, sortIssues, FilterParams, SortParams } from '../../../src/lib/issue-filtering';

const mockIssues = [
  {
    id: '1',
    title: 'Broken projector',
    location: 'Science Building Room 101',
    description: 'The projector is not turning on.',
    status: 'REPORTED',
    category: 'MAINTENANCE',
    priority: 'HIGH',
    assignedStaffId: null,
    impactLevel: 'MEDIUM',
    affectedStudentsCount: 30,
  },
  {
    id: '2',
    title: 'Leaky faucet',
    location: 'Library Restroom',
    description: 'Water is continuously leaking.',
    status: 'IN_PROGRESS',
    category: 'PLUMBING',
    priority: 'MEDIUM',
    assignedStaffId: 'staff-1',
    impactLevel: 'LOW',
    affectedStudentsCount: 5,
  },
  {
    id: '3',
    title: 'Wi-Fi down',
    location: 'Engineering Building',
    description: 'No internet connection in the entire building.',
    status: 'ASSIGNED',
    category: 'IT',
    priority: 'CRITICAL',
    assignedStaffId: 'staff-2',
    impactLevel: 'CRITICAL',
    affectedStudentsCount: 200,
  },
  {
    id: '4',
    title: 'Resolved heating issue',
    location: 'Science Building Room 202',
    description: 'Heater was not working.',
    status: 'RESOLVED',
    category: 'HVAC',
    priority: 'MEDIUM',
    assignedStaffId: 'staff-3',
    impactLevel: 'HIGH',
    affectedStudentsCount: 50,
  },
];

describe('issue-filtering', () => {
  describe('filterIssues', () => {
    it('should return all issues when filters are empty', () => {
      const filters: FilterParams = {};
      const result = filterIssues(mockIssues, filters);
      expect(result).toHaveLength(4);
      expect(result).toEqual(mockIssues);
    });

    it('should filter by search (title, location, description, case-insensitive)', () => {
      expect(filterIssues(mockIssues, { search: 'projector' })).toHaveLength(1);
      expect(filterIssues(mockIssues, { search: 'Projector' })).toHaveLength(1); // Case-insensitive title
      expect(filterIssues(mockIssues, { search: 'Science Building' })).toHaveLength(2); // Location match
      expect(filterIssues(mockIssues, { search: 'internet' })).toHaveLength(1); // Description match
      expect(filterIssues(mockIssues, { search: 'Nonexistent' })).toHaveLength(0); // No match
    });

    it('should filter by status', () => {
      expect(filterIssues(mockIssues, { status: 'REPORTED' })).toHaveLength(1);
      expect(filterIssues(mockIssues, { status: 'RESOLVED' })).toHaveLength(1);
      expect(filterIssues(mockIssues, { status: 'ALL' })).toHaveLength(4);
    });

    it('should filter by ACTIVE status', () => {
      const result = filterIssues(mockIssues, { status: 'ACTIVE' });
      expect(result).toHaveLength(3); // REPORTED, IN_PROGRESS, ASSIGNED
      expect(result.some(i => i.status === 'RESOLVED')).toBe(false);
    });

    it('should filter by category', () => {
      expect(filterIssues(mockIssues, { category: 'MAINTENANCE' })).toHaveLength(1);
      expect(filterIssues(mockIssues, { category: 'maintenance' })).toHaveLength(1); // Case-insensitive
      expect(filterIssues(mockIssues, { category: 'ALL' })).toHaveLength(4);
    });

    it('should filter by priority', () => {
      expect(filterIssues(mockIssues, { priority: 'HIGH' })).toHaveLength(1);
      expect(filterIssues(mockIssues, { priority: 'high' })).toHaveLength(1); // Case-insensitive
      expect(filterIssues(mockIssues, { priority: 'ALL' })).toHaveLength(4);
    });

    it('should filter by assignment', () => {
      expect(filterIssues(mockIssues, { assignment: 'all' })).toHaveLength(4);
      expect(filterIssues(mockIssues, { assignment: 'assigned' })).toHaveLength(3);
      expect(filterIssues(mockIssues, { assignment: 'unassigned' })).toHaveLength(1);
    });

    it('should filter by building', () => {
      expect(filterIssues(mockIssues, { building: 'Science Building' })).toHaveLength(2);
      expect(filterIssues(mockIssues, { building: 'science building' })).toHaveLength(2); // Case-insensitive startsWith
      expect(filterIssues(mockIssues, { building: 'Library' })).toHaveLength(1);
      expect(filterIssues(mockIssues, { building: 'ALL' })).toHaveLength(4);
    });

    it('should combine multiple filters', () => {
      const filters: FilterParams = {
        status: 'ACTIVE',
        building: 'Science Building',
        category: 'MAINTENANCE'
      };
      const result = filterIssues(mockIssues, filters);
      expect(result).toHaveLength(1);
      expect(result[0].title).toBe('Broken projector');
    });
  });

  describe('sortIssues', () => {
    it('should return issues as-is when no sorting is provided', () => {
      const result = sortIssues(mockIssues, {});
      expect(result).toEqual(mockIssues);
    });

    it('should sort by impactLevel (CRITICAL > HIGH > MEDIUM > LOW)', () => {
      const result = sortIssues(mockIssues, { sortBy: 'impactLevel' });
      expect(result[0].impactLevel).toBe('CRITICAL');
      expect(result[1].impactLevel).toBe('HIGH');
      expect(result[2].impactLevel).toBe('MEDIUM');
      expect(result[3].impactLevel).toBe('LOW');
    });

    it('should handle missing impactLevel when sorting', () => {
      const issuesWithMissing = [
        ...mockIssues,
        {
          id: '5',
          title: 'Unknown issue',
          location: 'Anywhere',
          status: 'REPORTED',
          category: 'OTHER',
        }
      ];
      const result = sortIssues(issuesWithMissing, { sortBy: 'impactLevel' });
      expect(result[0].impactLevel).toBe('CRITICAL');
      // The issue without impactLevel should be sorted to the end (rank 0)
      expect(result[result.length - 1].impactLevel).toBeUndefined();
    });

    it('should sort by affectedStudentsCount (descending)', () => {
      const result = sortIssues(mockIssues, { sortBy: 'affectedStudentsCount' });
      expect(result[0].affectedStudentsCount).toBe(200);
      expect(result[1].affectedStudentsCount).toBe(50);
      expect(result[2].affectedStudentsCount).toBe(30);
      expect(result[3].affectedStudentsCount).toBe(5);
    });

    it('should handle missing affectedStudentsCount when sorting', () => {
      const issuesWithMissing = [
        ...mockIssues,
        {
          id: '5',
          title: 'Unknown issue',
          location: 'Anywhere',
          status: 'REPORTED',
          category: 'OTHER',
        }
      ];
      const result = sortIssues(issuesWithMissing, { sortBy: 'affectedStudentsCount' });
      expect(result[0].affectedStudentsCount).toBe(200);
      // The issue without count should be treated as 0 and sorted to the end
      expect(result[result.length - 1].affectedStudentsCount).toBeUndefined();
    });
  });
});
