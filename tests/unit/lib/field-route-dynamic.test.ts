import { describe, expect, it } from 'vitest';
import {
  buildBuildingFieldRoutes,
  getCategoryToolMeta,
  parseLocationHierarchy,
} from '@/features/issues/utils/field-route';

describe('field-route dynamic categories and buildings', () => {
  it('formats dynamic department categories cleanly and infers domain tool hints', () => {
    const itMeta = getCategoryToolMeta('IT_SUPPORT');
    expect(itMeta.label).toBe('IT Support');
    expect(itMeta.toolHint).toContain('Ethernet tester');

    const hvacMeta = getCategoryToolMeta('HVAC_MAINTENANCE', {
      HVAC_MAINTENANCE: 'HVAC & Cooling',
    });
    expect(hvacMeta.label).toBe('HVAC & Cooling');
    expect(hvacMeta.toolHint).toContain('thermometer');
  });

  it('recognizes dynamically persisted buildings without commas via knownBuildings', () => {
    const parsed = parseLocationHierarchy('Engineering Innovation Hub Floor 3 Lab 305', [
      'Engineering Innovation Hub',
    ]);
    expect(parsed.building).toBe('Engineering Innovation Hub');
    expect(parsed.floor).toBe('Floor 3');
    expect(parsed.room).toBe('Lab 305');

    const clusters = buildBuildingFieldRoutes(
      [
        {
          id: 'iss-1',
          title: 'Switch port down',
          description: 'No link',
          category: 'IT_SUPPORT',
          status: 'ASSIGNED',
          priority: 'HIGH',
          location: 'Engineering Innovation Hub Floor 3 Lab 305',
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        },
      ],
      { knownBuildings: ['Engineering Innovation Hub'] }
    );
    expect(clusters[0].buildingName).toBe('Engineering Innovation Hub');
  });
});
