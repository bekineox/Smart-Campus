import { describe, expect, it } from 'vitest';
import {
  buildQrReportPath,
  formatStickerLocation,
  parseQrScanParams,
} from '@/features/issues/utils/qr-location';

describe('qr-location utilities', () => {
  it('formats sticker location with optional building, room, and assetId', () => {
    expect(formatStickerLocation('Science Building', 'Lab 204', 'ASSET-SCI-204')).toBe(
      'Science Building, Lab 204 [ASSET-SCI-204]'
    );
    expect(formatStickerLocation('Main Library', '3rd Floor')).toBe('Main Library, 3rd Floor');
  });

  it('builds /report-issue path with URL-encoded query parameters', () => {
    const path = buildQrReportPath({
      building: 'Science Building',
      room: 'Lab 204',
      assetId: 'ASSET-SCI-204',
      assetLabel: 'Smart Projector',
      category: 'CLASSROOM',
      latitude: 9.0348,
      longitude: 38.7621,
    });

    expect(path.startsWith('/report-issue?')).toBe(true);
    const params = new URLSearchParams(path.split('?')[1]);
    expect(params.get('building')).toBe('Science Building');
    expect(params.get('room')).toBe('Lab 204');
    expect(params.get('assetId')).toBe('ASSET-SCI-204');
    expect(params.get('category')).toBe('CLASSROOM');
    expect(params.get('lat')).toBe('9.0348');
    expect(params.get('lng')).toBe('38.7621');
  });

  it('parses preset by assetId and merges explicit query overrides', () => {
    const byAsset = parseQrScanParams(new URLSearchParams('assetId=ASSET-LIB-3F-AC'));
    expect(byAsset).not.toBeNull();
    expect(byAsset?.building).toBe('Main Library');
    expect(byAsset?.category).toBe('ELECTRICITY');
    expect(byAsset?.latitude).toBe('9.035200');
    expect(byAsset?.suggestedTitle).toContain('Main Library');

    const byCustom = parseQrScanParams(
      new URLSearchParams('building=Engineering+Block&room=Room+302&category=WATER&lat=9.031&lng=38.765')
    );
    expect(byCustom?.location).toBe('Engineering Block, Room 302');
    expect(byCustom?.category).toBe('WATER');
    expect(byCustom?.latitude).toBe('9.031000');

    expect(parseQrScanParams(new URLSearchParams())).toBeNull();
  });
});
