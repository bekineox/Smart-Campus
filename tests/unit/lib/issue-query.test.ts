import { describe, expect, it } from 'vitest';
import { buildIssuesWhereClause } from '@/features/issues/utils/issue-query';

describe('buildIssuesWhereClause', () => {
  it('enforces manager department isolation combined with server filters', () => {
    const params = new URLSearchParams({
      status: 'ACTIVE',
      category: 'IT_SUPPORT',
      priority: 'HIGH,CRITICAL',
      search: 'router',
    });

    const where = buildIssuesWhereClause(
      { id: 'mgr-1', role: 'STAFF', isManager: true, departmentId: 'dept-it' },
      params
    );

    expect(where).toEqual({
      AND: [
        { assignedDepartmentId: 'dept-it' },
        { status: { notIn: ['RESOLVED', 'REJECTED'] } },
        { category: { equals: 'IT_SUPPORT', mode: 'insensitive' } },
        { priority: { in: ['HIGH', 'CRITICAL'] } },
        {
          OR: [
            { title: { contains: 'router', mode: 'insensitive' } },
            { description: { contains: 'router', mode: 'insensitive' } },
            { location: { contains: 'router', mode: 'insensitive' } },
            { category: { contains: 'router', mode: 'insensitive' } },
          ],
        },
      ],
    });
  });

  it('scopes non-manager technicians to assigned, helper, or claimable pool issues', () => {
    const params = new URLSearchParams({ unassigned: 'true' });

    const where = buildIssuesWhereClause(
      { id: 'tech-1', role: 'STAFF', isManager: false, departmentId: 'dept-water' },
      params
    );

    expect(where).toEqual({
      AND: [
        {
          OR: [
            { assignedStaffId: 'tech-1' },
            { helpers: { some: { userId: 'tech-1' } } },
            {
              assignedDepartmentId: 'dept-water',
              assignedStaffId: null,
              status: { in: ['REPORTED', 'ASSIGNED'] },
              priority: { in: ['LOW', 'MEDIUM'] },
            },
          ],
        },
        { assignedStaffId: null },
      ],
    });
  });

  it('supports scope=mine, zone aliases, and departmentId=UNASSIGNED for students and admins', () => {
    const studentWhere = buildIssuesWhereClause(
      { id: 'stu-1', role: 'STUDENT' },
      new URLSearchParams({ scope: 'mine', building: 'Dormitory Block A' })
    );

    expect(studentWhere).toEqual({
      AND: [
        { authorId: 'stu-1' },
        {
          OR: [
            { location: { contains: 'Dormitory Block A', mode: 'insensitive' } },
            { location: { contains: 'dorm a', mode: 'insensitive' } },
            { location: { contains: 'dormitory a', mode: 'insensitive' } },
            { location: { contains: 'block a', mode: 'insensitive' } },
          ],
        },
      ],
    });

    const plainBuildingWhere = buildIssuesWhereClause(
      { id: 'stu-1', role: 'STUDENT' },
      new URLSearchParams({ building: 'Science Building' })
    );

    expect(plainBuildingWhere).toEqual({
      location: { contains: 'Science Building', mode: 'insensitive' },
    });

    const reverseAliasWhere = buildIssuesWhereClause(
      { id: 'stu-1', role: 'STUDENT' },
      new URLSearchParams({ building: 'Dorm A' })
    );

    expect(reverseAliasWhere).toEqual({
      OR: [
        { location: { contains: 'Dorm A', mode: 'insensitive' } },
        { location: { contains: 'dormitory block a', mode: 'insensitive' } },
        { location: { contains: 'dormitory a', mode: 'insensitive' } },
        { location: { contains: 'block a', mode: 'insensitive' } },
      ],
    });

    const adminWhere = buildIssuesWhereClause(
      { id: 'adm-1', role: 'ADMIN' },
      new URLSearchParams({ departmentId: 'UNASSIGNED', status: 'REPORTED,ASSIGNED' })
    );

    expect(adminWhere).toEqual({
      AND: [
        { status: { in: ['REPORTED', 'ASSIGNED'] } },
        { assignedDepartmentId: null },
      ],
    });
  });
});
