import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { fetchPublic, logout, clearAuth, fetchWithAuth, markAuthenticated } from '../../../src/lib/api';

describe('api.ts', () => {
  let originalFetch: typeof global.fetch;

  beforeEach(() => {
    vi.restoreAllMocks();
    originalFetch = global.fetch;
    global.fetch = vi.fn();

    // Mock localStorage and window
    Object.defineProperty(window, 'localStorage', {
      value: {
        removeItem: vi.fn(),
        setItem: vi.fn(),
      },
      writable: true
    });

    Object.defineProperty(window, 'location', {
      value: { href: '' },
      writable: true
    });
  });

  afterEach(() => {
    global.fetch = originalFetch;
  });

  describe('markAuthenticated', () => {
    it('should set auth tokens and dispatch storage event when no user is provided', () => {
      markAuthenticated();
      expect(window.localStorage.setItem).toHaveBeenCalledWith('token', '__smart_campus_cookie_auth__');
      expect(window.localStorage.removeItem).toHaveBeenCalledWith('refreshToken');
      expect(window.localStorage.setItem).not.toHaveBeenCalledWith('smartCampusUser', expect.any(String));
    });

    it('should set user data in localStorage if provided', () => {
      const user = { id: '1', email: 'test@test.com', name: 'Test', role: 'STUDENT' };
      markAuthenticated(user);
      expect(window.localStorage.setItem).toHaveBeenCalledWith('smartCampusUser', JSON.stringify(user));
    });
  });

  describe('fetchWithAuth', () => {
    it('should pass if the response is ok without 401', async () => {
      (global.fetch as any).mockResolvedValueOnce(new Response('OK', { status: 200 }));
      const response = await fetchWithAuth('/api/data');
      expect(response.status).toBe(200);
      expect(global.fetch).toHaveBeenCalledTimes(1);
    });

    it('should refresh token on 401 and retry original request if refresh succeeds', async () => {
      (global.fetch as any)
        .mockResolvedValueOnce(new Response('Unauthorized', { status: 401 })) // initial fetch
        .mockResolvedValueOnce(new Response(JSON.stringify({ user: { id: '1' } }), { status: 200 })) // refresh fetch
        .mockResolvedValueOnce(new Response('OK', { status: 200 })); // retry fetch

      const response = await fetchWithAuth('/api/data');
      expect(response.status).toBe(200);
      expect(global.fetch).toHaveBeenCalledTimes(3);
      expect(global.fetch).toHaveBeenNthCalledWith(2, '/api/auth/refresh', expect.any(Object));

      // Verify markAuthenticated was called internally
      expect(window.localStorage.setItem).toHaveBeenCalledWith('token', '__smart_campus_cookie_auth__');
    });

    it('should handle json parsing error during refresh gracefully', async () => {
      // Mock refresh response that is ok but not valid JSON
      const invalidJsonResponse = new Response('Invalid JSON', { status: 200 });
      // Create a spy/mock on the json method that will reject
      invalidJsonResponse.json = vi.fn().mockRejectedValueOnce(new SyntaxError('Unexpected token'));

      (global.fetch as any)
        .mockResolvedValueOnce(new Response('Unauthorized', { status: 401 })) // initial fetch
        .mockResolvedValueOnce(invalidJsonResponse) // refresh fetch
        .mockResolvedValueOnce(new Response('OK', { status: 200 })); // retry fetch

      const response = await fetchWithAuth('/api/data');
      expect(response.status).toBe(200);
      expect(global.fetch).toHaveBeenCalledTimes(3);

      // With empty JSON, it falls back to the else branch (no data.user)
      expect(window.localStorage.removeItem).toHaveBeenCalledWith('refreshToken');
    });

    it('should safely ignore network errors in doRefresh and clear auth', async () => {
      // The issue description referenced a missing error path test for a background
      // fetch catching network errors. Since the profile fetch is no longer in
      // markAuthenticated, we simulate the equivalent background refresh error path
      // in doRefresh which is the current location of the API refactoring.
      (global.fetch as any)
        .mockResolvedValueOnce(new Response('Unauthorized', { status: 401 })) // initial fetch
        .mockRejectedValueOnce(new Error('Network error')); // refresh fetch throws

      const response = await fetchWithAuth('/api/data');

      // Wait for catch block to execute and clearAuth to be called
      expect(global.fetch).toHaveBeenCalledTimes(2);
      expect(window.localStorage.removeItem).toHaveBeenCalledWith('token');
      expect(window.location.href).toBe('/login');
      // The original 401 response is returned
      expect(response.status).toBe(401);
    });
  });

  describe('fetchPublic', () => {
    it('should set Content-Type to application/json if not set and body is string', async () => {
      (global.fetch as any).mockResolvedValueOnce(new Response());
      await fetchPublic('/api/test', { body: JSON.stringify({ test: 'data' }) });

      const fetchCall = (global.fetch as any).mock.calls[0];
      const headers = fetchCall[1].headers;
      expect(headers.get('Content-Type')).toBe('application/json');
    });

    it('should catch error when fetch rejects in public wrapper', async () => {
      // Simulate network error
      (global.fetch as any).mockRejectedValueOnce(new Error('Network failure'));
      await expect(fetchPublic('/api/test')).rejects.toThrow('Network failure');
    });
  });

  describe('logout', () => {
    it('should call fetch and clearAuth on success', async () => {
      (global.fetch as any).mockResolvedValueOnce({ ok: true });

      await logout();

      expect(global.fetch).toHaveBeenCalledWith('/api/auth/logout', {
        method: 'POST',
        credentials: 'include',
      });
      expect(window.localStorage.removeItem).toHaveBeenCalledWith('token');
    });

    it('should still clearAuth even if fetch throws an error', async () => {
      (global.fetch as any).mockRejectedValueOnce(new Error('Network error'));

      await logout();

      expect(global.fetch).toHaveBeenCalledWith('/api/auth/logout', {
        method: 'POST',
        credentials: 'include',
      });
      expect(window.localStorage.removeItem).toHaveBeenCalledWith('token');
      expect(window.localStorage.removeItem).toHaveBeenCalledWith('refreshToken');
      expect(window.localStorage.removeItem).toHaveBeenCalledWith('smartCampusUser');
      expect(window.location.href).toBe('/login');
    });
  });
});
