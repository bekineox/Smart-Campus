import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { RateLimiter } from '@/lib/rate-limit';

describe('RateLimiter', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.clearAllTimers();
    vi.useRealTimers();
  });

  it('should allow requests under the limit', () => {
    const limiter = new RateLimiter({ maxRequests: 2, windowMs: 1000 });

    expect(limiter.isRateLimited('test-key')).toBe(false);
    expect(limiter.isRateLimited('test-key')).toBe(false);
  });

  it('should block requests over the limit', () => {
    const limiter = new RateLimiter({ maxRequests: 2, windowMs: 1000 });

    expect(limiter.isRateLimited('test-key')).toBe(false);
    expect(limiter.isRateLimited('test-key')).toBe(false);
    expect(limiter.isRateLimited('test-key')).toBe(true);
  });

  it('should reset the limit after the window expires', () => {
    const limiter = new RateLimiter({ maxRequests: 1, windowMs: 1000 });

    expect(limiter.isRateLimited('test-key')).toBe(false);
    expect(limiter.isRateLimited('test-key')).toBe(true);

    // Advance time beyond the window
    vi.advanceTimersByTime(1001);

    expect(limiter.isRateLimited('test-key')).toBe(false);
  });

  it('should expire entries properly based on LRUCache TTL', () => {
    const windowMs = 1000;
    const limiter = new RateLimiter({ maxRequests: 1, windowMs });

    // Request 1: starts at t=0, resetAt=1000
    limiter.isRateLimited('key-a');

    // Advance slightly and add another key
    vi.advanceTimersByTime(500); // t=500
    // Request 2: starts at t=500, resetAt=1500
    limiter.isRateLimited('key-b');

    // Both are rate limited currently
    expect(limiter.isRateLimited('key-a')).toBe(true);
    expect(limiter.isRateLimited('key-b')).toBe(true);

    // Advance time to t=1001.
    // 'key-a' (resetAt=1000) should be expired
    vi.advanceTimersByTime(501);

    expect(limiter.isRateLimited('key-b')).toBe(true); // Should still be rate limited! (count goes from 2 to 3)

    // For key-a, it expired, so asking again should be false (allowed, count=1)
    expect(limiter.isRateLimited('key-a')).toBe(false);
  });

  it('should clear cache entries exactly at boundary', () => {
    const windowMs = 1000;
    const limiter = new RateLimiter({ maxRequests: 1, windowMs });

    limiter.isRateLimited('boundary-key'); // resetAt = Date.now() + 1000

    // Advance to EXACTLY the reset time
    vi.advanceTimersByTime(windowMs);

    // At exactly the reset time, it is still considered rate limited (now > resetAt is false)
    expect(limiter.isRateLimited('boundary-key')).toBe(true);

    // Advance 1ms past
    vi.advanceTimersByTime(1);

    // Now it should be allowed
    expect(limiter.isRateLimited('boundary-key')).toBe(false);
  });

  it('should evict least recently used entries when exceeding maxSize', () => {
    const limiter = new RateLimiter({ maxRequests: 1, windowMs: 1000, maxSize: 2 });

    // Add 2 entries to fill the cache
    limiter.isRateLimited('key-1');
    limiter.isRateLimited('key-2');

    // Both are rate limited now
    expect(limiter.isRateLimited('key-1')).toBe(true);
    expect(limiter.isRateLimited('key-2')).toBe(true);

    // Add a 3rd entry. This should evict the least recently used ('key-1' because 'key-2' was accessed last above)
    limiter.isRateLimited('key-3');

    // 'key-1' should have been evicted, so it is treated as a new request
    expect(limiter.isRateLimited('key-1')).toBe(false);

    // 'key-2' and 'key-3' are rate limited
    expect(limiter.isRateLimited('key-3')).toBe(true);
  });
});
