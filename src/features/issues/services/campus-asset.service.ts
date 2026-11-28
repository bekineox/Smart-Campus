import { z } from 'zod';
import { prisma } from '@/lib/prisma';
import { getClientIp, type AuthenticatedUser } from '@/lib/auth';
import { createAuditLog } from '@/lib/audit';
import { toCategoryKey } from '@/features/issues/utils/categories';
import {
  CAMPUS_ASSET_PRESETS,
  type CampusAssetPreset,
} from '@/features/issues/utils/qr-location';
import { CAMPUS_ZONE_PRESETS, dedupeSavedZones } from '@/features/issues/utils/building-watch';
import { parseLocationHierarchy } from '@/features/issues/utils/field-route';

export const UpsertCampusAssetSchema = z.object({
  assetId: z.string().trim().min(2).max(64).optional(),
  building: z.string().trim().min(2, 'Building / zone is required').max(100),
  room: z.string().trim().min(1, 'Room / area is required').max(120),
  assetLabel: z.string().trim().min(1).max(120).optional(),
  category: z.string().trim().min(2).max(40),
  latitude: z.union([z.number(), z.string()]).optional().nullable(),
  longitude: z.union([z.number(), z.string()]).optional().nullable(),
});

export type UpsertCampusAssetInput = z.infer<typeof UpsertCampusAssetSchema>;

export class CampusAssetServiceError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.name = 'CampusAssetServiceError';
    this.status = status;
  }
}

function assertAssetManager(user: AuthenticatedUser) {
  if (user.role === 'ADMIN') return;
  if (user.role === 'STAFF' && user.isManager) return;
  throw new CampusAssetServiceError(
    'Only campus administrators and department managers can manage QR room stickers.',
    403
  );
}

function parseOptionalCoord(val: number | string | null | undefined): number | null {
  if (val === undefined || val === null || String(val).trim() === '') return null;
  const num = Number(val);
  return Number.isFinite(num) ? Number(num.toFixed(6)) : null;
}

function normalizeAssetId(raw: string | undefined, building: string): string {
  const trimmed = raw?.trim().toUpperCase().replace(/[^A-Z0-9_-]+/g, '-');
  if (trimmed && trimmed.length >= 2) return trimmed.slice(0, 64);
  const prefix = building
    .trim()
    .replace(/[^A-Za-z0-9]/g, '')
    .slice(0, 4)
    .toUpperCase() || 'LOC';
  const suffix = Math.floor(100 + Math.random() * 900);
  return `ASSET-${prefix}-${suffix}`;
}

export async function listCampusAssets(): Promise<{
  assets: CampusAssetPreset[];
  buildings: string[];
}> {
  try {
    const [dbAssets, recentIssueLocations] = await Promise.all([
      prisma.campusAsset.findMany({
        orderBy: [{ isDefault: 'asc' }, { createdAt: 'desc' }, { building: 'asc' }],
      }),
      prisma.issue.findMany({
        select: { location: true },
        orderBy: { createdAt: 'desc' },
        take: 250,
      }),
    ]);

    const assets: CampusAssetPreset[] =
      dbAssets.length > 0
        ? dbAssets.map((a) => ({
            assetId: a.assetId,
            building: a.building,
            room: a.room,
            assetLabel: a.assetLabel,
            category: toCategoryKey(a.category) || a.category,
            ...(a.latitude !== null ? { latitude: a.latitude } : {}),
            ...(a.longitude !== null ? { longitude: a.longitude } : {}),
          }))
        : CAMPUS_ASSET_PRESETS;

    const discoveredBuildings = recentIssueLocations
      .map((i) => parseLocationHierarchy(i.location).building)
      .filter((b) => b && b !== 'Unspecified Building');

    const buildings = dedupeSavedZones(
      [
        ...assets.map((a) => a.building),
        ...discoveredBuildings,
        ...CAMPUS_ZONE_PRESETS,
      ],
      60
    ).sort((a, b) => a.localeCompare(b));

    return { assets, buildings };
  } catch (err) {
    console.warn('Falling back to default campus asset presets:', err);
    return {
      assets: CAMPUS_ASSET_PRESETS,
      buildings: [...CAMPUS_ZONE_PRESETS].sort((a, b) => a.localeCompare(b)),
    };
  }
}

export async function upsertCampusAsset(
  user: AuthenticatedUser,
  input: UpsertCampusAssetInput,
  req: Request
): Promise<CampusAssetPreset> {
  assertAssetManager(user);

  const cleanBuilding = input.building.trim();
  const cleanRoom = input.room.trim();
  const cleanAssetId = normalizeAssetId(input.assetId, cleanBuilding);
  const cleanLabel = input.assetLabel?.trim() || `${cleanRoom} Facility`;
  const normalizedCategory = toCategoryKey(input.category) || 'CLASSROOM';
  const latitude = parseOptionalCoord(input.latitude);
  const longitude = parseOptionalCoord(input.longitude);

  const saved = await prisma.campusAsset.upsert({
    where: { assetId: cleanAssetId },
    create: {
      assetId: cleanAssetId,
      building: cleanBuilding,
      room: cleanRoom,
      assetLabel: cleanLabel,
      category: normalizedCategory,
      latitude,
      longitude,
      isDefault: false,
      createdById: user.id,
    },
    update: {
      building: cleanBuilding,
      room: cleanRoom,
      assetLabel: cleanLabel,
      category: normalizedCategory,
      latitude,
      longitude,
    },
  });

  await createAuditLog({
    req,
    actor: user,
    action: 'asset.sticker.upsert',
    targetType: 'CampusAsset',
    targetId: saved.assetId,
    metadata: {
      assetId: saved.assetId,
      building: saved.building,
      room: saved.room,
      category: saved.category,
      ip: getClientIp(req),
    },
  });

  return {
    assetId: saved.assetId,
    building: saved.building,
    room: saved.room,
    assetLabel: saved.assetLabel,
    category: saved.category,
    ...(saved.latitude !== null ? { latitude: saved.latitude } : {}),
    ...(saved.longitude !== null ? { longitude: saved.longitude } : {}),
  };
}

export async function deleteCampusAsset(
  user: AuthenticatedUser,
  rawAssetId: string,
  req: Request
): Promise<void> {
  assertAssetManager(user);

  const cleanId = rawAssetId.trim();
  const existing = await prisma.campusAsset.findFirst({
    where: { assetId: { equals: cleanId, mode: 'insensitive' } },
  });

  if (!existing) {
    throw new CampusAssetServiceError(`Asset "${cleanId}" not found.`, 404);
  }

  await prisma.campusAsset.delete({ where: { id: existing.id } });

  await createAuditLog({
    req,
    actor: user,
    action: 'asset.sticker.delete',
    targetType: 'CampusAsset',
    targetId: existing.assetId,
    metadata: {
      assetId: existing.assetId,
      building: existing.building,
      room: existing.room,
    },
  });
}
