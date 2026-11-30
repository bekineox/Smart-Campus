import { beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({
  getAuthUser: vi.fn(),
  issueFindUnique: vi.fn(),
  commentFindUnique: vi.fn(),
  commentFindFirst: vi.fn(),
  commentUpdate: vi.fn(),
  commentDelete: vi.fn(),
  deleteImage: vi.fn(),
}));

vi.mock('@/lib/auth', () => ({
  getAuthUser: mocks.getAuthUser,
}));

vi.mock('@/lib/cloudinary', async () => {
  const actual = await vi.importActual<typeof import('@/lib/cloudinary')>('@/lib/cloudinary');
  return {
    ...actual,
    deleteImage: mocks.deleteImage,
    uploadImageBuffer: vi.fn(),
    resolveImageUploadError: vi.fn(),
  };
});

vi.mock('@/lib/prisma', () => ({
  prisma: {
    issue: {
      findUnique: mocks.issueFindUnique,
    },
    comment: {
      findUnique: mocks.commentFindUnique,
      findFirst: mocks.commentFindFirst,
      update: mocks.commentUpdate,
      delete: mocks.commentDelete,
    },
  },
}));

import { extractCommentImagePublicId } from '@/lib/cloudinary';
import { DELETE as commentDelete, PATCH as commentPatch } from '@/app/api/issues/[id]/comments/[commentId]/route';
import { DELETE as uploadDelete } from '@/app/api/issues/upload/route';

const COMMENT_IMAGE_URL =
  'https://res.cloudinary.com/demo/image/upload/v1710000000/smart-campus/comments/photo-123.jpg';

describe('Comment editing & Cloudinary image cleanup', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.deleteImage.mockResolvedValue(undefined);
    mocks.commentFindFirst.mockResolvedValue(null);
  });

  it('extracts publicId strictly for smart-campus/comments Cloudinary URLs', () => {
    expect(extractCommentImagePublicId(COMMENT_IMAGE_URL)).toBe(
      'smart-campus/comments/photo-123'
    );
    expect(
      extractCommentImagePublicId(
        'https://res.cloudinary.com/demo/image/upload/v1710000000/smart-campus/issues/other.jpg'
      )
    ).toBeNull();
    expect(extractCommentImagePublicId('https://evil.example.com/smart-campus/comments/x.jpg')).toBeNull();
  });

  it('allows comment author to PATCH text and cleans up removed attachment image', async () => {
    mocks.getAuthUser.mockResolvedValue({ id: 'stu-1', role: 'STUDENT' });
    mocks.issueFindUnique.mockResolvedValue({ id: 'iss-1', authorId: 'stu-1', helpers: [] });
    mocks.commentFindUnique.mockResolvedValue({
      id: 'com-1',
      issueId: 'iss-1',
      authorId: 'stu-1',
      content: 'Old comment text',
      imageUrl: COMMENT_IMAGE_URL,
      isInternal: false,
    });
    mocks.commentUpdate.mockResolvedValue({
      id: 'com-1',
      content: 'Edited comment text',
      imageUrl: null,
      authorId: 'stu-1',
      author: { id: 'stu-1', name: 'Student One', email: 's@campus.edu', role: 'STUDENT' },
    });

    const res = await commentPatch(
      new Request('http://localhost/api/issues/iss-1/comments/com-1', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ content: 'Edited comment text', imageUrl: null }),
      }),
      { params: Promise.resolve({ id: 'iss-1', commentId: 'com-1' }) }
    );

    expect(res.status).toBe(200);
    expect(mocks.commentUpdate).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: 'com-1' },
        data: { content: 'Edited comment text', imageUrl: null },
      })
    );
    expect(mocks.deleteImage).toHaveBeenCalledWith('smart-campus/comments/photo-123');
  });

  it('blocks non-authors from editing comments (403) and rejects empty edits (400)', async () => {
    mocks.getAuthUser.mockResolvedValue({ id: 'adm-1', role: 'ADMIN' });
    mocks.issueFindUnique.mockResolvedValue({ id: 'iss-1', helpers: [] });
    mocks.commentFindUnique.mockResolvedValue({
      id: 'com-1',
      issueId: 'iss-1',
      authorId: 'stu-1',
      content: 'Original',
      imageUrl: null,
      isInternal: false,
    });

    const forbidden = await commentPatch(
      new Request('http://localhost/api/issues/iss-1/comments/com-1', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ content: 'Admin rewrite' }),
      }),
      { params: Promise.resolve({ id: 'iss-1', commentId: 'com-1' }) }
    );
    expect(forbidden.status).toBe(403);

    mocks.getAuthUser.mockResolvedValue({ id: 'stu-1', role: 'STUDENT' });
    const invalid = await commentPatch(
      new Request('http://localhost/api/issues/iss-1/comments/com-1', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ content: '   ', imageUrl: null }),
      }),
      { params: Promise.resolve({ id: 'iss-1', commentId: 'com-1' }) }
    );
    expect(invalid.status).toBe(400);
  });

  it('deletes Cloudinary image when deleting a comment with an attachment', async () => {
    mocks.getAuthUser.mockResolvedValue({ id: 'stu-1', role: 'STUDENT' });
    mocks.issueFindUnique.mockResolvedValue({ id: 'iss-1', helpers: [] });
    mocks.commentFindUnique.mockResolvedValue({
      id: 'com-1',
      issueId: 'iss-1',
      authorId: 'stu-1',
      imageUrl: COMMENT_IMAGE_URL,
      isInternal: false,
    });
    mocks.commentDelete.mockResolvedValue({ id: 'com-1' });

    const res = await commentDelete(
      new Request('http://localhost/api/issues/iss-1/comments/com-1', { method: 'DELETE' }),
      { params: Promise.resolve({ id: 'iss-1', commentId: 'com-1' }) }
    );

    expect(res.status).toBe(200);
    expect(mocks.deleteImage).toHaveBeenCalledWith('smart-campus/comments/photo-123');
  });

  it('deletes unsubmitted comment upload via DELETE /api/issues/upload unless linked to a comment', async () => {
    mocks.getAuthUser.mockResolvedValue({ id: 'stu-1', role: 'STUDENT' });

    const badUrlRes = await uploadDelete(
      new Request('http://localhost/api/issues/upload', {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          imageUrl: 'https://res.cloudinary.com/demo/image/upload/v1/smart-campus/issues/iss.jpg',
        }),
      })
    );
    expect(badUrlRes.status).toBe(400);

    mocks.commentFindFirst.mockResolvedValueOnce({ id: 'com-existing' });
    const linkedRes = await uploadDelete(
      new Request('http://localhost/api/issues/upload', {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ imageUrl: COMMENT_IMAGE_URL }),
      })
    );
    expect(linkedRes.status).toBe(409);

    mocks.commentFindFirst.mockResolvedValueOnce(null);
    const okRes = await uploadDelete(
      new Request('http://localhost/api/issues/upload', {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ imageUrl: COMMENT_IMAGE_URL }),
      })
    );
    expect(okRes.status).toBe(200);
    expect(mocks.deleteImage).toHaveBeenCalledWith('smart-campus/comments/photo-123');
  });
});
