import { http, HttpResponse } from 'msw';

const BASE_URL = process.env.NEXT_PUBLIC_APP_URL ?? 'http://localhost:3000';

export const mockStudent = {
  id: 'user-student-1',
  email: 'student@test.edu',
  name: 'Test Student',
  role: 'STUDENT',
  departmentId: null,
  isManager: false,
};

export const mockAdmin = {
  id: 'user-admin-1',
  email: 'admin@test.edu',
  name: 'Test Admin',
  role: 'ADMIN',
  departmentId: null,
  isManager: false,
};

export const mockIssue = {
  id: 'issue-1',
  title: 'Broken Light',
  description: 'The hallway light on floor 2 is flickering constantly.',
  category: 'ELECTRICITY',
  location: 'Block B, Room 204',
  priority: 'MEDIUM',
  status: 'REPORTED',
  impactLevel: 'LOW',
  affectedStudentsCount: 0,
  supportVotesCount: 0,
  createdAt: new Date('2026-01-01T08:00:00Z').toISOString(),
  updatedAt: new Date('2026-01-01T08:00:00Z').toISOString(),
};

const jsonHeaders = { 'Content-Type': 'application/json' };

/**
 * Default API handlers for the Smart Campus backend.
 *
 * Individual tests can override any of these with `server.use(...)`.
 * Relative and absolute URL forms are both registered so handlers match
 * regardless of how the code under test issues the request.
 */
export const handlers = [
  // --- Auth ---------------------------------------------------------------
  http.post('*/api/auth/login', async ({ request }) => {
    const body = (await request.json().catch(() => ({}))) as {
      email?: string;
      password?: string;
    };

    if (!body.email || !body.password) {
      return HttpResponse.json({ message: 'Validation failed' }, { status: 400 });
    }
    if (body.password === 'wrong-password') {
      return HttpResponse.json({ message: 'Invalid credentials' }, { status: 401 });
    }

    return new HttpResponse(JSON.stringify({ user: mockStudent }), {
      status: 200,
      headers: [
        ['Content-Type', 'application/json'],
        ['Set-Cookie', 'sc_access_token=mock-access-token; Path=/; HttpOnly'],
        ['Set-Cookie', 'sc_refresh_token=mock-refresh-token; Path=/; HttpOnly'],
        ['Set-Cookie', 'sc_auth_present=1; Path=/'],
      ],
    });
  }),

  http.post('*/api/auth/refresh', async ({ request }) => {
    const body = (await request.json().catch(() => ({}))) as {
      refreshToken?: string;
    } | null;

    if (body?.refreshToken === 'mock-refresh-token') {
      return new HttpResponse(
        JSON.stringify({
          accessToken: 'mock-access-token-2',
          refreshToken: 'mock-refresh-token-2',
          user: mockStudent,
        }),
        { status: 200, headers: jsonHeaders },
      );
    }
    return HttpResponse.json({ message: 'Refresh token is required' }, { status: 401 });
  }),

  http.post('*/api/auth/logout', () => {
    return HttpResponse.json({ success: true });
  }),

  http.get('*/api/auth/profile', () => {
    // Unauthenticated by default; tests override with server.use().
    return HttpResponse.json({ message: 'Unauthorized' }, { status: 401 });
  }),

  // --- Issues -------------------------------------------------------------
  http.get('*/api/issues', () => {
    return HttpResponse.json([mockIssue]);
  }),

  http.post('*/api/issues', async () => {
    return HttpResponse.json({ ...mockIssue, id: 'issue-new' }, { status: 201 });
  }),

  http.get(`*/api/issues/:id`, ({ params }) => {
    return HttpResponse.json({ ...mockIssue, id: params.id });
  }),

  // --- Uploads ------------------------------------------------------------
  http.post('*/api/issues/upload', () => {
    return HttpResponse.json([
      {
        url: `${BASE_URL}/mock-uploads/comment.png`,
        publicId: 'smart-campus/comments/mock-comment',
      },
    ]);
  }),

  http.post('*/api/issues/:id/after-photo', ({ params }) => {
    return HttpResponse.json({
      ...mockIssue,
      id: params.id,
      afterImageUrl: `${BASE_URL}/mock-uploads/after.png`,
      afterImagePublicId: 'smart-campus/issues/mock-after',
    });
  }),

  // --- Notifications ------------------------------------------------------
  http.get('*/api/notifications', () => {
    return HttpResponse.json([]);
  }),
];
