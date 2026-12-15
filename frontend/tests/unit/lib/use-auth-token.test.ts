import { describe, expect, it, vi, afterEach, beforeEach } from 'vitest';
import { getUserIdFromToken, getUserRoleFromToken } from '@/lib/use-auth-token';

const COOKIE_AUTH_TOKEN_MARKER = '__smart_campus_cookie_auth__';

describe('use-auth-token', () => {
  beforeEach(() => {
    vi.stubGlobal('localStorage', {
      getItem: vi.fn(),
      setItem: vi.fn(),
      removeItem: vi.fn(),
    });
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  describe('getUserIdFromToken', () => {
    it('returns null if token is not provided', () => {
      expect(getUserIdFromToken(null)).toBeNull();
      expect(getUserIdFromToken(undefined)).toBeNull();
      expect(getUserIdFromToken('')).toBeNull();
    });

    it('returns user id from localStorage if token is the cookie marker', () => {
      vi.mocked(localStorage.getItem).mockReturnValue(JSON.stringify({ id: 'user-123' }));
      expect(getUserIdFromToken(COOKIE_AUTH_TOKEN_MARKER)).toBe('user-123');
      expect(localStorage.getItem).toHaveBeenCalledWith('smartCampusUser');
    });

    it('returns null if token is the cookie marker but localStorage has no user data', () => {
      vi.mocked(localStorage.getItem).mockReturnValue(null);
      expect(getUserIdFromToken(COOKIE_AUTH_TOKEN_MARKER)).toBeNull();
    });

    it('extracts user id from a valid JWT token', () => {
      const payload = { sub: 'user-456' };
      const token = `header.${btoa(JSON.stringify(payload))}.signature`;
      expect(getUserIdFromToken(token)).toBe('user-456');
    });

    it('handles invalid token string and falls back to localStorage', () => {
      vi.mocked(localStorage.getItem).mockReturnValue(JSON.stringify({ id: 'fallback-id' }));
      expect(getUserIdFromToken('invalid-token-without-dots')).toBe('fallback-id');
    });

    it('returns null for invalid token if localStorage is empty', () => {
      vi.mocked(localStorage.getItem).mockReturnValue(null);
      expect(getUserIdFromToken('invalid.token.here')).toBeNull();
    });

    it('handles token with invalid base64 payload and falls back to localStorage', () => {
      vi.mocked(localStorage.getItem).mockReturnValue(JSON.stringify({ id: 'fallback-id-b64' }));
      const token = `header.not-base-64!.signature`;
      expect(getUserIdFromToken(token)).toBe('fallback-id-b64');
    });

    it('handles token with valid base64 but invalid JSON payload and falls back to localStorage', () => {
      vi.mocked(localStorage.getItem).mockReturnValue(JSON.stringify({ id: 'fallback-id-json' }));
      const token = `header.${btoa('invalid-json')}.signature`;
      expect(getUserIdFromToken(token)).toBe('fallback-id-json');
    });
  });

  describe('getUserRoleFromToken', () => {
    it('returns null if token is not provided', () => {
      expect(getUserRoleFromToken(null)).toBeNull();
      expect(getUserRoleFromToken(undefined)).toBeNull();
      expect(getUserRoleFromToken('')).toBeNull();
    });

    it('returns user role from localStorage if token is the cookie marker', () => {
      vi.mocked(localStorage.getItem).mockReturnValue(JSON.stringify({ role: 'admin' }));
      expect(getUserRoleFromToken(COOKIE_AUTH_TOKEN_MARKER)).toBe('admin');
      expect(localStorage.getItem).toHaveBeenCalledWith('smartCampusUser');
    });

    it('extracts user role from a valid JWT token', () => {
      const payload = { role: 'user' };
      const token = `header.${btoa(JSON.stringify(payload))}.signature`;
      expect(getUserRoleFromToken(token)).toBe('user');
    });

    it('handles invalid token string and falls back to localStorage', () => {
      vi.mocked(localStorage.getItem).mockReturnValue(JSON.stringify({ role: 'fallback-role' }));
      expect(getUserRoleFromToken('invalid-token-without-dots')).toBe('fallback-role');
    });
  });
});
