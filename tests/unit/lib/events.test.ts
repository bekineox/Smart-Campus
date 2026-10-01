import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { EventEmitter } from 'events';

describe('events.ts', () => {
  let originalEnv: string | undefined;

  beforeEach(() => {
    originalEnv = process.env.NODE_ENV;
    vi.resetModules();
    // clear the global state
    delete (global as any).notificationEmitter;
  });

  afterEach(() => {
    if (originalEnv) vi.stubEnv('NODE_ENV', originalEnv); else vi.unstubAllEnvs();
  });

  it('should export a notificationEmitter instance', async () => {
    const { notificationEmitter } = await import('@/lib/events');
    expect(notificationEmitter).toBeInstanceOf(EventEmitter);
  });

  it('should set max listeners to 200', async () => {
    const { notificationEmitter } = await import('@/lib/events');
    expect(notificationEmitter.getMaxListeners()).toBe(200);
  });

  it('should set global notificationEmitter in development/test environment', async () => {
    vi.stubEnv('NODE_ENV', 'development');
    const { notificationEmitter } = await import('@/lib/events');
    expect((global as any).notificationEmitter).toBe(notificationEmitter);
  });

  it('should not set global notificationEmitter in production environment', async () => {
    vi.stubEnv('NODE_ENV', 'production');
    await import('@/lib/events');
    expect((global as any).notificationEmitter).toBeUndefined();
  });

  it('should reuse existing global notificationEmitter if present', async () => {
    const mockEmitter = new EventEmitter();
    (global as any).notificationEmitter = mockEmitter;

    const { notificationEmitter } = await import('@/lib/events');

    expect(notificationEmitter).toBe(mockEmitter);
    expect(notificationEmitter.getMaxListeners()).toBe(200);
  });
});
