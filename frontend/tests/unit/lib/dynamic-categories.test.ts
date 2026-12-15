import { describe, expect, it } from 'vitest';
import { CreateIssueSchema, IssueCategoryEnum } from '@/shared';
import {
  formatCategoryLabel,
  getCategoryTicketPrefix,
  toCategoryKey,
} from '@/features/issues/utils/categories';
import { getQuickSymptomsForCategory } from '@/features/issues/utils/quick-report-presets';

describe('Dynamic operational categories & validation', () => {
  it('normalizes arbitrary operational department names into valid IssueCategory keys', () => {
    expect(toCategoryKey('Lab')).toBe('LAB');
    expect(toCategoryKey('IT Support')).toBe('IT_SUPPORT');
    expect(IssueCategoryEnum.parse('Lab')).toBe('LAB');
    expect(IssueCategoryEnum.parse('it support')).toBe('IT_SUPPORT');

    const parsed = CreateIssueSchema.parse({
      title: 'Microscope power strip failure',
      description: 'Outlet bench B4 has no power during chemistry lab.',
      category: 'Lab',
      location: 'Science Building, Lab 204',
    });
    expect(parsed.category).toBe('LAB');
  });

  it('formats dynamic labels, ticket prefixes, and fallback quick symptom presets', () => {
    expect(formatCategoryLabel('LAB')).toBe('Lab');
    expect(formatCategoryLabel('IT_SUPPORT')).toBe('IT Support');
    expect(
      formatCategoryLabel('LAB', [
        {
          value: 'LAB',
          label: 'Science Labs',
          emoji: '🛠️',
          prefix: 'LAB',
          departmentId: 'dept-lab',
          departmentName: 'Science Labs',
          isOperational: true,
          isCore: false,
          isReportable: true,
        },
      ])
    ).toBe('Science Labs');

    expect(getCategoryTicketPrefix('LAB')).toBe('LAB');
    expect(getCategoryTicketPrefix('IT_SUPPORT')).toBe('ITS');

    const labSymptoms = getQuickSymptomsForCategory('LAB');
    expect(labSymptoms.length).toBeGreaterThan(0);
    expect(labSymptoms[0].title).toContain('Lab');
  });
});
