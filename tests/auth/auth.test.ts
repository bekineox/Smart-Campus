import { describe, it, expect } from 'vitest';
import { hashRefreshToken } from '../../src/lib/auth';

describe('auth', () => {
  it('hashRefreshToken produces consistent sha256 hmac', () => {
    const token = 'test-refresh-token';
    const hash1 = hashRefreshToken(token);
    const hash2 = hashRefreshToken(token);
    expect(hash1).toBe(hash2);
    expect(hash1.length).toBe(64);
  });
});
