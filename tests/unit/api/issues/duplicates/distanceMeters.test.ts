import { describe, it, expect } from 'vitest';
import { distanceMeters } from '@/app/api/issues/duplicates/distance';

describe('distanceMeters', () => {
  it('returns null if any coordinate is missing', () => {
    expect(distanceMeters()).toBeNull();
    expect(distanceMeters(1)).toBeNull();
    expect(distanceMeters(1, 2)).toBeNull();
    expect(distanceMeters(1, 2, 3)).toBeNull();
    expect(distanceMeters(1, null, 3, 4)).toBeNull();
  });

  it('calculates the distance between two coordinates correctly', () => {
    // Distance from London to Paris is ~343km
    const londonLat = 51.5074;
    const londonLon = -0.1278;
    const parisLat = 48.8566;
    const parisLon = 2.3522;

    const distance = distanceMeters(londonLat, londonLon, parisLat, parisLon);
    expect(distance).not.toBeNull();
    expect(distance).toBeGreaterThan(340_000);
    expect(distance).toBeLessThan(350_000);
  });

  it('returns 0 when coordinates are identical', () => {
    expect(distanceMeters(1, 1, 1, 1)).toBe(0);
  });
});
