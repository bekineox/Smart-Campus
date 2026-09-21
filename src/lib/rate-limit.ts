import { LRUCache } from 'lru-cache';

interface RateLimitConfig {
  maxRequests: number;
  windowMs: number;
  maxSize?: number;
}

interface RateLimitEntry {
  count: number;
  resetAt: number;
}

export class RateLimiter {
  private cache: LRUCache<string, RateLimitEntry>;
  private maxRequests: number;
  private windowMs: number;

  constructor(config: RateLimitConfig) {
    this.maxRequests = config.maxRequests;
    this.windowMs = config.windowMs;

    this.cache = new LRUCache({
      max: config.maxSize || 10000,
      ttl: this.windowMs,
    });
  }

  /**
   * Checks if the given key (e.g. IP address) has exceeded the rate limit.
   * Returns true if rate limited (i.e. blocked), false otherwise.
   */
  public isRateLimited(key: string): boolean {
    const now = Date.now();
    const entry = this.cache.get(key);

    if (!entry || now > entry.resetAt) {
      // First request or window expired
      this.cache.set(key, { count: 1, resetAt: now + this.windowMs });
      return false;
    }

    if (entry.count >= this.maxRequests) {
      return true; // Rate limit exceeded
    }

    entry.count += 1;
    this.cache.set(key, entry);
    return false;
  }
}
