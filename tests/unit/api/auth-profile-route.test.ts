import { beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({
  getAuthUser: vi.fn(),
  userFindUnique: vi.fn(),
  userUpdate: vi.fn(),
  getStudentSavedZones: vi.fn(),
  setStudentSavedZones: vi.fn(),
}));

vi.mock('@/lib/auth', () => ({
  getAuthUser: mocks.getAuthUser,
}));

vi.mock('@/lib/prisma', () => ({
  prisma: {
    user: {
      findUnique: mocks.userFindUnique,
      update: mocks.userUpdate,
    },
  },
}));

vi.mock('@/features/issues/services/building-watch.service', () => ({
  getStudentSavedZones: mocks.getStudentSavedZones,
  setStudentSavedZones: mocks.setStudentSavedZones,
}));

import { PATCH } from '@/app/api/auth/profile/route';

const makePatchReq = (body: unknown) =>
  new Request('http://localhost:3000/api/auth/profile', {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });

describe('PATCH /api/auth/profile specialty handling', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.getStudentSavedZones.mockResolvedValue([]);
    mocks.setStudentSavedZones.mockResolvedValue([]);
  });

  it('allows STAFF users to update their name and trade specialty', async () => {
    mocks.getAuthUser.mockResolvedValue({
      id: 'staff-1',
      email: 'alex@campus.edu',
      name: 'Alex Tech',
      role: 'STAFF',
      departmentId: 'dept-1',
      isManager: false,
    });
    mocks.userUpdate.mockResolvedValue({
      id: 'staff-1',
      email: 'alex@campus.edu',
      name: 'Alex Rivera',
      role: 'STAFF',
      departmentId: 'dept-1',
      isManager: false,
      availability: 'AVAILABLE',
      specialty: 'High-Voltage Electrical',
      department: { id: 'dept-1', name: 'Electrical' },
    });

    const res = await PATCH(
      makePatchReq({
        name: '  Alex Rivera  ',
        specialty: '  High-Voltage Electrical  ',
      })
    );

    expect(res.status).toBe(200);
    expect(mocks.userUpdate).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: 'staff-1' },
        data: {
          name: 'Alex Rivera',
          specialty: 'High-Voltage Electrical',
        },
      })
    );
    const json = await res.json();
    expect(json.specialty).toBe('High-Voltage Electrical');
  });

  it('normalizes blank specialty to null so staff can clear it', async () => {
    mocks.getAuthUser.mockResolvedValue({
      id: 'staff-1',
      email: 'alex@campus.edu',
      name: 'Alex Tech',
      role: 'STAFF',
      departmentId: 'dept-1',
    });
    mocks.userUpdate.mockResolvedValue({
      id: 'staff-1',
      name: 'Alex Tech',
      specialty: null,
    });

    const res = await PATCH(makePatchReq({ specialty: '   ' }));
    expect(res.status).toBe(200);
    expect(mocks.userUpdate).toHaveBeenCalledWith(
      expect.objectContaining({
        data: { specialty: null },
      })
    );
  });

  it('rejects specialty updates from non-staff accounts with 403', async () => {
    mocks.getAuthUser.mockResolvedValue({
      id: 'stu-1',
      email: 'stu@campus.edu',
      name: 'Student',
      role: 'STUDENT',
    });

    const res = await PATCH(makePatchReq({ specialty: 'Plumbing' }));
    expect(res.status).toBe(403);
    expect(mocks.userUpdate).not.toHaveBeenCalled();
  });

  it('rejects specialties exceeding 80 characters with 400', async () => {
    mocks.getAuthUser.mockResolvedValue({
      id: 'staff-1',
      email: 'alex@campus.edu',
      name: 'Alex Tech',
      role: 'STAFF',
    });

    const res = await PATCH(makePatchReq({ specialty: 'x'.repeat(81) }));
    expect(res.status).toBe(400);
    expect(mocks.userUpdate).not.toHaveBeenCalled();
  });
});
