import { describe, it, expect, vi } from 'vitest';
import { IssueService } from '@/features/issues/services/issue.service';
import { prisma } from '@/lib/prisma';
import { Prisma } from '@prisma/client';

// Since the method is private, we can bypass TypeScript's access modifier for testing
const isIdenticalUpdate = (IssueService as any).isIdenticalUpdate.bind(IssueService);

describe('IssueService.isIdenticalUpdate', () => {
  it('should return false if new images are provided', () => {
    const existingIssue = { id: '1', title: 'Issue 1', description: 'desc', images: [] } as unknown as Prisma.IssueGetPayload<{ include: { images: true } }>;
    const sanitizedData = {};
    const newFiles = [new File([''], 'test.png')] as any;

    expect(isIdenticalUpdate(existingIssue, sanitizedData, newFiles)).toBe(false);
  });

  it('should return true if no new images and no fields to update', () => {
    const existingIssue = { id: '1', title: 'Issue 1', description: 'desc', images: [] } as unknown as Prisma.IssueGetPayload<{ include: { images: true } }>;
    const sanitizedData = {};
    const newFiles: File[] = [];

    expect(isIdenticalUpdate(existingIssue, sanitizedData, newFiles)).toBe(true);
  });

  it('should return true if supplied fields exactly match the existing values', () => {
    const existingIssue = { id: '1', title: 'Issue 1', description: 'desc', category: 'MAINTENANCE', status: 'OPEN', images: [] } as unknown as Prisma.IssueGetPayload<{ include: { images: true } }>;
    const sanitizedData = { title: 'Issue 1', category: 'MAINTENANCE' };
    const newFiles: File[] = [];

    expect(isIdenticalUpdate(existingIssue, sanitizedData, newFiles)).toBe(true);
  });

  it('should return false if a supplied field differs from the existing value', () => {
    const existingIssue = { id: '1', title: 'Issue 1', description: 'desc', category: 'MAINTENANCE', status: 'OPEN', images: [] } as unknown as Prisma.IssueGetPayload<{ include: { images: true } }>;
    const sanitizedData = { title: 'Issue 1', category: 'CLEANING' };
    const newFiles: File[] = [];

    expect(isIdenticalUpdate(existingIssue, sanitizedData, newFiles)).toBe(false);
  });

  it('should return false if a supplied field is new (did not exist before)', () => {
     const existingIssue = { id: '1', title: 'Issue 1', description: 'desc', images: [] } as unknown as Prisma.IssueGetPayload<{ include: { images: true } }>;
     const sanitizedData = { category: 'CLEANING' };
     const newFiles: File[] = [];

     expect(isIdenticalUpdate(existingIssue, sanitizedData, newFiles)).toBe(false);
  });

  it('should treat null and undefined as equivalent (normalizedNew === normalizedExisting)', () => {
    // When existing is undefined/missing and new is null
    const existingIssue1 = { id: '1', title: 'Issue 1', description: 'desc', images: [] } as unknown as Prisma.IssueGetPayload<{ include: { images: true } }>;
    const sanitizedData1 = { priority: null };
    const newFiles: File[] = [];

    expect(isIdenticalUpdate(existingIssue1, sanitizedData1, newFiles)).toBe(true);

    // When existing is null and new is undefined
    const existingIssue2 = { id: '2', title: 'Issue 2', description: 'desc', priority: null, images: [] } as unknown as Prisma.IssueGetPayload<{ include: { images: true } }>;
    const sanitizedData2 = { priority: undefined };
    expect(isIdenticalUpdate(existingIssue2, sanitizedData2, newFiles)).toBe(true);
  });

  it('should return false if a field is updated from a value to null', () => {
    const existingIssue = { id: '1', title: 'Issue 1', priority: 'HIGH', images: [] } as unknown as Prisma.IssueGetPayload<{ include: { images: true } }>;
    const sanitizedData = { priority: null };
    const newFiles: File[] = [];

    expect(isIdenticalUpdate(existingIssue, sanitizedData, newFiles)).toBe(false);
  });

  it('should return true when helperStaffIds matches existing helpers regardless of order', () => {
    const existingIssue = {
      id: '1',
      title: 'Issue 1',
      images: [],
      helpers: [{ userId: 'u2' }, { userId: 'u1' }],
    } as unknown as Prisma.IssueGetPayload<{ include: { images: true } }>;

    expect(isIdenticalUpdate(existingIssue, { helperStaffIds: ['u1', 'u2'] }, [])).toBe(true);
  });

  it('should return false when helperStaffIds adds or removes a crew member', () => {
    const existingIssue = {
      id: '1',
      title: 'Issue 1',
      images: [],
      helpers: [{ userId: 'u1' }],
    } as unknown as Prisma.IssueGetPayload<{ include: { images: true } }>;

    expect(isIdenticalUpdate(existingIssue, { helperStaffIds: ['u1', 'u2'] }, [])).toBe(false);
    expect(isIdenticalUpdate(existingIssue, { helperStaffIds: [] }, [])).toBe(false);
  });
});

describe('IssueService.validateAssignments', () => {
  const validateAssignments = (IssueService as any).validateAssignments.bind(IssueService);

  it('clears previous assignedStaffId when ADMIN reassigns to a new department', async () => {
    const deptSpy = vi
      .spyOn(prisma.department, 'findFirst')
      .mockResolvedValueOnce({ id: 'dept-new' } as any);

    const sanitized: Record<string, unknown> = { assignedDepartmentId: 'dept-new' };
    await validateAssignments(
      { id: 'admin-1', role: 'ADMIN' },
      {
        assignedDepartmentId: 'dept-old',
        assignedStaffId: 'staff-old',
        helpers: [],
      },
      sanitized
    );

    expect(sanitized.assignedDepartmentId).toBe('dept-new');
    expect(sanitized.assignedStaffId).toBeNull();
    deptSpy.mockRestore();
  });
});
