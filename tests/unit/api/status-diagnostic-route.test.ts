import { beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({
  getAuthUser: vi.fn(),
  issueFindUnique: vi.fn(),
  issueUpdate: vi.fn(),
  commentCreate: vi.fn(),
  createNotification: vi.fn(),
  createAuditLog: vi.fn(),
  clearBlockerOnTerminalTransition: vi.fn(),
}));

vi.mock('@/lib/auth', () => ({
  getAuthUser: mocks.getAuthUser,
}));

vi.mock('@/lib/prisma', () => ({
  prisma: {
    issue: {
      findUnique: mocks.issueFindUnique,
      update: mocks.issueUpdate,
    },
    comment: {
      create: mocks.commentCreate,
    },
  },
}));

vi.mock('@/features/notifications/services/notification.service', () => ({
  createNotification: mocks.createNotification,
}));

vi.mock('@/lib/audit', () => ({
  createAuditLog: mocks.createAuditLog,
}));

vi.mock('@/features/issues/services/work-blocker.service', () => ({
  clearBlockerOnTerminalTransition: mocks.clearBlockerOnTerminalTransition,
}));

import { PATCH } from '@/app/api/issues/[id]/status/route';

const makeReq = (body: unknown) =>
  new Request('http://localhost:3000/api/issues/issue-1/status', {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });

const makeParams = () => ({ params: Promise.resolve({ id: 'issue-1' }) });

describe('PATCH /api/issues/[id]/status with diagnostic summary', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.createNotification.mockResolvedValue(undefined);
    mocks.createAuditLog.mockResolvedValue(undefined);
    mocks.clearBlockerOnTerminalTransition.mockResolvedValue(undefined);
    mocks.commentCreate.mockResolvedValue({ id: 'comment-1' });
  });

  it('requires after photo before moving to VERIFICATION', async () => {
    mocks.getAuthUser.mockResolvedValue({
      id: 'tech-1',
      name: 'Alex Tech',
      role: 'STAFF',
      isManager: false,
      departmentId: 'dept-1',
    });
    mocks.issueFindUnique.mockResolvedValue({
      id: 'issue-1',
      title: 'Leaky pipe',
      status: 'IN_PROGRESS',
      authorId: 'stu-1',
      assignedStaffId: 'tech-1',
      assignedDepartmentId: 'dept-1',
      afterImageUrl: null,
    });

    const res = await PATCH(
      makeReq({ status: 'VERIFICATION' }),
      makeParams()
    );
    expect(res.status).toBe(400);
  });

  it('saves internal Completion Diagnostic comment and clears blocker when transitioning to VERIFICATION', async () => {
    mocks.getAuthUser.mockResolvedValue({
      id: 'tech-1',
      name: 'Alex Tech',
      role: 'STAFF',
      isManager: false,
      departmentId: 'dept-1',
    });
    mocks.issueFindUnique.mockResolvedValue({
      id: 'issue-1',
      title: 'Leaky pipe',
      status: 'IN_PROGRESS',
      authorId: 'stu-1',
      assignedStaffId: 'tech-1',
      assignedDepartmentId: 'dept-1',
      afterImageUrl: 'https://res.cloudinary.com/demo/after.jpg',
    });
    mocks.issueUpdate.mockResolvedValue({
      id: 'issue-1',
      status: 'VERIFICATION',
    });

    const res = await PATCH(
      makeReq({
        status: 'VERIFICATION',
        diagnosticSummary: {
          rootCause: 'Worn seal / gasket',
          actionTaken: 'Replaced compression gasket and pressure tested',
          partsUsed: '15mm rubber gasket',
          safetyTested: true,
        },
      }),
      makeParams()
    );

    expect(res.status).toBe(200);
    expect(mocks.commentCreate).toHaveBeenCalledWith({
      data: expect.objectContaining({
        issueId: 'issue-1',
        authorId: 'tech-1',
        isInternal: true,
        content: expect.stringContaining('[Completion Diagnostic]'),
      }),
    });
    expect(mocks.clearBlockerOnTerminalTransition).toHaveBeenCalledWith(
      'issue-1',
      'VERIFICATION',
      'Leaky pipe',
      expect.objectContaining({ id: 'tech-1' }),
      expect.any(Request)
    );
  });

  it('allows skipping diagnostic summary when marking VERIFICATION', async () => {
    mocks.getAuthUser.mockResolvedValue({
      id: 'tech-1',
      name: 'Alex Tech',
      role: 'STAFF',
      isManager: false,
      departmentId: 'dept-1',
    });
    mocks.issueFindUnique.mockResolvedValue({
      id: 'issue-1',
      title: 'Leaky pipe',
      status: 'IN_PROGRESS',
      authorId: 'stu-1',
      assignedStaffId: 'tech-1',
      assignedDepartmentId: 'dept-1',
      afterImageUrl: 'https://res.cloudinary.com/demo/after.jpg',
    });
    mocks.issueUpdate.mockResolvedValue({
      id: 'issue-1',
      status: 'VERIFICATION',
    });

    const res = await PATCH(
      makeReq({ status: 'VERIFICATION' }),
      makeParams()
    );

    expect(res.status).toBe(200);
    expect(mocks.commentCreate).not.toHaveBeenCalled();
  });

  it('allows an assisting crew helper to advance ticket status and denies unrelated staff', async () => {
    mocks.getAuthUser.mockResolvedValue({
      id: 'helper-1',
      name: 'Helper Tech',
      role: 'STAFF',
      isManager: false,
      departmentId: 'dept-1',
    });
    mocks.issueFindUnique.mockResolvedValue({
      id: 'issue-1',
      title: 'Leaky pipe',
      status: 'ASSIGNED',
      authorId: 'stu-1',
      assignedStaffId: 'tech-1',
      assignedDepartmentId: 'dept-1',
      helpers: [{ userId: 'helper-1' }],
      afterImageUrl: null,
    });
    mocks.issueUpdate.mockResolvedValue({
      id: 'issue-1',
      status: 'IN_PROGRESS',
    });

    const allowedRes = await PATCH(makeReq({ status: 'IN_PROGRESS' }), makeParams());
    expect(allowedRes.status).toBe(200);

    mocks.getAuthUser.mockResolvedValue({
      id: 'other-tech',
      name: 'Other Tech',
      role: 'STAFF',
      isManager: false,
      departmentId: 'dept-1',
    });
    const deniedRes = await PATCH(makeReq({ status: 'IN_PROGRESS' }), makeParams());
    expect(deniedRes.status).toBe(403);
  });

  it('rejects ASSIGNED/IN_PROGRESS tickets with reason comment, notification, blocker clear, and denies helpers/resolved tickets', async () => {
    mocks.getAuthUser.mockResolvedValue({
      id: 'tech-1',
      name: 'Alex Tech',
      role: 'STAFF',
      isManager: false,
      departmentId: 'dept-1',
    });
    mocks.issueFindUnique.mockResolvedValue({
      id: 'issue-1',
      title: 'Leaky pipe',
      status: 'ASSIGNED',
      authorId: 'stu-1',
      assignedStaffId: 'tech-1',
      assignedDepartmentId: 'dept-1',
      helpers: [],
      afterImageUrl: null,
    });
    mocks.issueUpdate.mockResolvedValue({
      id: 'issue-1',
      status: 'REJECTED',
    });

    const res = await PATCH(
      makeReq({ status: 'REJECTED', rejectionReason: 'Duplicate report' }),
      makeParams()
    );

    expect(res.status).toBe(200);
    expect(mocks.commentCreate).toHaveBeenCalledWith({
      data: expect.objectContaining({
        issueId: 'issue-1',
        authorId: 'tech-1',
        isInternal: false,
        content: '[Ticket Rejected] Duplicate report',
      }),
    });
    expect(mocks.createNotification).toHaveBeenCalledWith(
      'stu-1',
      expect.stringContaining('Reason: Duplicate report'),
      'issue-1'
    );
    expect(mocks.clearBlockerOnTerminalTransition).toHaveBeenCalledWith(
      'issue-1',
      'REJECTED',
      'Leaky pipe',
      expect.objectContaining({ id: 'tech-1' }),
      expect.any(Request)
    );

    // Assisting crew (helper) cannot reject ticket
    mocks.getAuthUser.mockResolvedValue({
      id: 'helper-1',
      name: 'Helper Tech',
      role: 'STAFF',
      isManager: false,
      departmentId: 'dept-1',
    });
    mocks.issueFindUnique.mockResolvedValue({
      id: 'issue-1',
      title: 'Leaky pipe',
      status: 'IN_PROGRESS',
      authorId: 'stu-1',
      assignedStaffId: 'tech-1',
      assignedDepartmentId: 'dept-1',
      helpers: [{ userId: 'helper-1' }],
    });
    const helperRejectRes = await PATCH(
      makeReq({ status: 'REJECTED', rejectionReason: 'Duplicate' }),
      makeParams()
    );
    expect(helperRejectRes.status).toBe(403);

    // Cannot reject a ticket already in RESOLVED state
    mocks.getAuthUser.mockResolvedValue({
      id: 'mgr-1',
      name: 'Manager',
      role: 'STAFF',
      isManager: true,
      departmentId: 'dept-1',
    });
    mocks.issueFindUnique.mockResolvedValue({
      id: 'issue-1',
      title: 'Leaky pipe',
      status: 'RESOLVED',
      authorId: 'stu-1',
      assignedStaffId: 'tech-1',
      assignedDepartmentId: 'dept-1',
      helpers: [],
    });
    const resolvedRejectRes = await PATCH(makeReq({ status: 'REJECTED' }), makeParams());
    expect(resolvedRejectRes.status).toBe(400);
  });
});
