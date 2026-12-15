import { describe, expect, it } from 'vitest';
import {
  buildCampusLandmarks,
  buildGoogleMapsUrl,
  computeCampusMapBounds,
  isValidCoordinatePair,
  projectCoordsToPercent,
  unprojectPercentToCoords,
} from '@/features/issues/utils/campus-map';

describe('campus-map utilities', () => {
  it('validates coordinate pairs accurately', () => {
    expect(isValidCoordinatePair(9.0352, 38.7614)).toBe(true);
    expect(isValidCoordinatePair('9.035200', '38.761400')).toBe(true);
    expect(isValidCoordinatePair('', '38.7614')).toBe(false);
    expect(isValidCoordinatePair(null, 38.7614)).toBe(false);
    expect(isValidCoordinatePair(95, 38.7614)).toBe(false);
    expect(isValidCoordinatePair(9.0352, 200)).toBe(false);
  });

  it('deduplicates building landmarks and computes round-trip map projections', () => {
    const landmarks = buildCampusLandmarks([
      {
        assetId: 'A1',
        building: 'Main Library',
        room: '1st Floor',
        assetLabel: 'AC',
        category: 'ELECTRICITY',
        latitude: 9.0352,
        longitude: 38.7614,
      },
      {
        assetId: 'A2',
        building: 'main library',
        room: '2nd Floor',
        assetLabel: 'Lights',
        category: 'ELECTRICITY',
        latitude: 9.0353,
        longitude: 38.7615,
      },
      {
        assetId: 'A3',
        building: 'Science Building',
        room: 'Lab 204',
        assetLabel: 'Projector',
        category: 'CLASSROOM',
        latitude: 9.0348,
        longitude: 38.7621,
      },
    ]);

    expect(landmarks).toHaveLength(2);
    const bounds = computeCampusMapBounds(landmarks);
    const projected = projectCoordsToPercent(9.0352, 38.7614, bounds);
    const roundTrip = unprojectPercentToCoords(projected.xPct, projected.yPct, bounds);

    expect(roundTrip.latitude).toBeCloseTo(9.0352, 4);
    expect(roundTrip.longitude).toBeCloseTo(38.7614, 4);
  });

  it('builds encoded Google Maps query links', () => {
    expect(buildGoogleMapsUrl(9.0352, 38.7614)).toBe(
      'https://www.google.com/maps?q=9.0352%2C38.7614'
    );
  });
});
