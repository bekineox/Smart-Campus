import { describe, expect, it } from 'vitest';
import {
  buildZonesLocationWhere,
  dedupeSavedZones,
  doesLocationMatchZone,
  getZoneVariants,
  isAdvisoryRelevantToZone,
} from '@/features/issues/utils/building-watch';
import { SavedCampusZonesSchema } from '@/shared';

describe('building-watch utilities', () => {
  it('deduplicates saved zones case-insensitively and caps at 3', () => {
    expect(
      dedupeSavedZones([
        ' Main Library ',
        'main library',
        'Dormitory Block A',
        'Science Building',
        'Central Cafeteria',
      ])
    ).toEqual(['Main Library', 'Dormitory Block A', 'Science Building']);
  });

  it('matches locations and building aliases cleanly', () => {
    expect(
      doesLocationMatchZone('Dormitory Block A, 2nd Floor West Restrooms', 'Dormitory Block A')
    ).toBe(true);
    expect(
      doesLocationMatchZone('Dorm B, Room 204, Bathroom', 'Dormitory Block B')
    ).toBe(true);
    expect(
      doesLocationMatchZone('Science Building, Lab 204', 'Main Library')
    ).toBe(false);
    expect(getZoneVariants('Dormitory Block A')).toEqual([
      'Dormitory Block A',
      'dorm a',
      'dormitory a',
      'block a',
    ]);
    expect(getZoneVariants('Dorm A')).toEqual([
      'Dorm A',
      'dormitory block a',
      'dormitory a',
      'block a',
    ]);
    expect(getZoneVariants('Science Building')).toEqual(['Science Building']);
  });

  it('matches campus advisories relevant to saved zones', () => {
    expect(
      isAdvisoryRelevantToZone(
        {
          title: 'Scheduled Water Shutoff',
          message: 'Maintenance in Dormitory Block A from 10:00 to 12:00.',
        },
        'Dormitory Block A'
      )
    ).toBe(true);

    expect(
      isAdvisoryRelevantToZone(
        {
          title: 'Cafeteria Deep Clean',
          message: 'Central Cafeteria closing early today.',
        },
        'Science Building'
      )
    ).toBe(false);
  });

  it('validates max 3 zones in SavedCampusZonesSchema', () => {
    expect(
      SavedCampusZonesSchema.parse(['Dormitory Block A', 'Science Building'])
    ).toHaveLength(2);
    expect(() =>
      SavedCampusZonesSchema.parse(['A1', 'B2', 'C3', 'D4'])
    ).toThrow();
  });

  it('builds case-insensitive Prisma location OR filter across zones and aliases', () => {
    expect(buildZonesLocationWhere([])).toBeUndefined();
    expect(buildZonesLocationWhere(['Science Building'])).toEqual({
      location: { contains: 'Science Building', mode: 'insensitive' },
    });
    expect(buildZonesLocationWhere(['Dormitory Block A'])).toEqual({
      OR: [
        { location: { contains: 'Dormitory Block A', mode: 'insensitive' } },
        { location: { contains: 'dorm a', mode: 'insensitive' } },
        { location: { contains: 'dormitory a', mode: 'insensitive' } },
        { location: { contains: 'block a', mode: 'insensitive' } },
      ],
    });
  });
});
