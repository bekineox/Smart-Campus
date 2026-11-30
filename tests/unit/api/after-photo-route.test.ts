import { beforeEach, describe, expect, it, vi } from 'vitest';

const {
  getAuthUser,
  findUniqueIssue,
  updateIssue,
  canExecuteIssueWork,
  validateImageUpload,
  uploadImageBuffer,
  deleteImage,
} = vi.hoisted(() => ({
  getAuthUser: vi.fn(),
  findUniqueIssue: vi.fn(),
  updateIssue: vi.fn(),
  canExecuteIssueWork: vi.fn(),
  validateImageUpload: vi.fn(),
  uploadImageBuffer: vi.fn(),
  deleteImage: vi.fn(),
}));

vi.mock('@/lib/auth', () => ({ getAuthUser }));
vi.mock('@/lib/prisma', () => ({
  prisma: {
    issue: {
      findUnique: findUniqueIssue,
      update: updateIssue,
    },
  },
}));
vi.mock('@/features/issues/utils/issue-permissions', () => ({
  canExecuteIssueWork,
  getIssueExecuteForbiddenMessage: vi.fn().mockReturnValue('Forbidden'),
}));
vi.mock('@/lib/upload-validation', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/lib/upload-validation')>();
  return {
    ...actual,
    validateImageUpload,
  };
});
vi.mock('@/lib/cloudinary', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/lib/cloudinary')>();
  return {
    ...actual,
    uploadImageBuffer,
    deleteImage,
  };
});

import { POST } from '@/app/api/issues/[id]/after-photo/route';

describe('POST /api/issues/[id]/after-photo', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    getAuthUser.mockResolvedValue({ id: 'staff-1', role: 'STAFF', departmentId: 'dept-1' });
    findUniqueIssue.mockResolvedValue({
      id: 'issue-1',
      afterImageUrl: 'https://res.cloudinary.com/demo/old.jpg',
      afterImagePublicId: 'smart-campus/issues/old',
      assignedDepartmentId: 'dept-1',
    });
    canExecuteIssueWork.mockReturnValue(true);
    validateImageUpload.mockResolvedValue(Buffer.from('valid-png'));
  });

  it('does not delete existing image when Cloudinary upload fails with invalid config', async () => {
    uploadImageBuffer.mockRejectedValueOnce({
      http_code: 401,
      message: 'Invalid cloud_name smart-campus',
    });

    const formData = new FormData();
    formData.append('file', new File(['abc'], 'fix.png', { type: 'image/png' }));

    const req = {
      formData: async () => formData,
    } as unknown as Request;

    const res = await POST(req, { params: Promise.resolve({ id: 'issue-1' }) });
    const body = await res.json();

    expect(res.status).toBe(503);
    expect(body.message).toContain('Cloudinary');
    expect(deleteImage).not.toHaveBeenCalled();
    expect(updateIssue).not.toHaveBeenCalled();
  });

  it('uploads replacement photo first, updates issue, and deletes previous asset', async () => {
    uploadImageBuffer.mockResolvedValueOnce({
      url: 'https://res.cloudinary.com/demo/new.jpg',
      publicId: 'smart-campus/issues/new',
    });
    updateIssue.mockResolvedValueOnce({
      id: 'issue-1',
      afterImageUrl: 'https://res.cloudinary.com/demo/new.jpg',
      afterImagePublicId: 'smart-campus/issues/new',
    });

    const formData = new FormData();
    formData.append('file', new File(['abc'], 'fix.png', { type: 'image/png' }));

    const req = {
      formData: async () => formData,
    } as unknown as Request;

    const res = await POST(req, { params: Promise.resolve({ id: 'issue-1' }) });
    const body = await res.json();

    expect(res.status).toBe(200);
    expect(body.afterImagePublicId).toBe('smart-campus/issues/new');
    expect(uploadImageBuffer).toHaveBeenCalledTimes(1);
    expect(updateIssue).toHaveBeenCalledTimes(1);
    expect(deleteImage).toHaveBeenCalledWith('smart-campus/issues/old');
  });
});
