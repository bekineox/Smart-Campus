import { describe, it, expect } from 'vitest';
import { formatDate } from '@/lib/utils';

describe('formatDate', () => {
  it('formats date', () => {
    expect(formatDate(new Date('2024-01-01'))).toContain('2024');
  });
});
