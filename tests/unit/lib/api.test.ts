import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { fetchPublic, logout, clearAuth } from '../../../src/lib/api';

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
