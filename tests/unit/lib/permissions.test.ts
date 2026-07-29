import { describe, it, expect } from 'vitest';
import { hasPermission } from '@/lib/permissions';
describe('permissions', () => {
  it('admin has access', () => {
    expect(hasPermission('ADMIN', 'manage')).toBe(true);
  });
});
