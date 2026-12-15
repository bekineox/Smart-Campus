import { describe, expect, it } from 'vitest';
import { getCategoryEmoji, humanizeCategoryKey } from '@/features/issues/utils/categories';
import { getQuickSymptomsForCategory } from '@/features/issues/utils/quick-report-presets';
import { getCategoryVisual } from '@/features/issues/components/category-icon';

describe('Dynamic department category UX helpers', () => {
  it('provides domain-tailored quick symptoms for newly created operational departments', () => {
    const itSymptoms = getQuickSymptomsForCategory('IT_SUPPORT');
    expect(itSymptoms.some((s) => s.label === 'Wi-Fi / network down')).toBe(true);

    const hvacSymptoms = getQuickSymptomsForCategory('HVAC_SERVICES');
    expect(hvacSymptoms.some((s) => s.label === 'AC not cooling')).toBe(true);

    const labSymptoms = getQuickSymptomsForCategory('LAB');
    expect(labSymptoms.some((s) => s.label === 'Fume hood / ventilation')).toBe(true);

    const customSymptoms = getQuickSymptomsForCategory('ATHLETICS_FACILITIES');
    expect(customSymptoms[0].label).toContain('Athletics Facilities');
  });

  it('resolves clean emojis, icons, and labels for dynamic categories', () => {
    expect(humanizeCategoryKey('IT_SUPPORT')).toBe('IT Support');
    expect(getCategoryEmoji('IT_SUPPORT')).toBe('💻');
    expect(getCategoryEmoji('HVAC_SERVICES')).toBe('❄️');
    expect(getCategoryEmoji('LAB')).toBe('🔬');

    const itVisual = getCategoryVisual('IT_SUPPORT');
    expect(itVisual.label).toBe('IT Support');
    expect(itVisual.color).toContain('sky');
  });
});
