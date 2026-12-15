import {
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import type { Request } from 'express';
import { z } from 'zod';
import {
  CAMPUS_ASSET_PRESETS,
  CAMPUS_ZONE_PRESETS,
  dedupeSavedZones,
  parseLocationHierarchy,
  toCategoryKey,
  type AuthenticatedUser,
  type CampusAssetPreset,
} from '@smart-campus/shared';
import { AuditService } from '../../common/services/audit.service';
import { getClientIp } from '../../common/utils/request-meta';
import { PrismaService } from '../../prisma/prisma.service';

export const UpsertCampusAssetSchema = z.object({
  assetId: z.string().trim().min(2).max(64).optional(),
  building: z.string().trim().min(2, 'Building / zone is required').max(100),
  room: z.string().trim().min(1, 'Room / area is required').max(120),
  assetLabel: z.string().trim().min(1).max(120).optional(),
  category: z.string().trim().min(2).max(40),
  latitude: z.union([z.number(), z.string()]).optional().nullable(),
  longitude: z.union([z.number(), z.string()]).optional().nullable(),
});

export type UpsertCampusAssetDto = z.infer<typeof UpsertCampusAssetSchema>;

@Injectable()
export class AssetsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly auditService: AuditService,
  ) {}

  private assertAssetManager(user: AuthenticatedUser) {
    if (user.role === 'ADMIN') return;
    if (user.role === 'STAFF' && user.isManager) return;
    throw new ForbiddenException(
      'Only campus administrators and department managers can manage QR room stickers.',
    );
  }

  private parseOptionalCoord(val: number | string | null | undefined): number | null {
    if (val === undefined || val === null || String(val).trim() === '') return null;
    const num = Number(val);
    return Number.isFinite(num) ? Number(num.toFixed(6)) : null;
  }

  private normalizeAssetId(raw: string | undefined, building: string): string {
    const trimmed = raw?.trim().toUpperCase().replace(/[^A-Z0-9_-]+/g, '-');
    if (trimmed && trimmed.length >= 2) return trimmed.slice(0, 64);
    const prefix =
      building
        .trim()
        .replace(/[^A-Za-z0-9]/g, '')
        .slice(0, 4)
        .toUpperCase() || 'LOC';
    const suffix = Math.floor(100 + Math.random() * 900);
    return `ASSET-${prefix}-${suffix}`;
  }

  async listAssets(): Promise<{
    assets: CampusAssetPreset[];
    buildings: string[];
  }> {
    try {
      const [dbAssets, recentIssueLocations] = await Promise.all([
        this.prisma.campusAsset.findMany({
          orderBy: [{ isDefault: 'asc' }, { createdAt: 'desc' }, { building: 'asc' }],
        }),
        this.prisma.issue.findMany({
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
        [...assets.map((a) => a.building), ...discoveredBuildings, ...CAMPUS_ZONE_PRESETS],
        60,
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

  async upsertAsset(
    user: AuthenticatedUser,
    input: UpsertCampusAssetDto,
    req: Request,
  ): Promise<CampusAssetPreset> {
    this.assertAssetManager(user);

    const cleanBuilding = input.building.trim();
    const cleanRoom = input.room.trim();
    const cleanAssetId = this.normalizeAssetId(input.assetId, cleanBuilding);
    const cleanLabel = input.assetLabel?.trim() || `${cleanRoom} Facility`;
    const normalizedCategory = toCategoryKey(input.category) || 'CLASSROOM';
    const latitude = this.parseOptionalCoord(input.latitude);
    const longitude = this.parseOptionalCoord(input.longitude);

    const saved = await this.prisma.campusAsset.upsert({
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

    await this.auditService.createAuditLog({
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

  async deleteAsset(
    user: AuthenticatedUser,
    rawAssetId: string,
    req: Request,
  ): Promise<{ deleted: true; assetId: string }> {
    this.assertAssetManager(user);

    const cleanId = rawAssetId.trim();
    const existing = await this.prisma.campusAsset.findFirst({
      where: { assetId: { equals: cleanId, mode: 'insensitive' } },
    });

    if (!existing) {
      throw new NotFoundException(`Asset "${cleanId}" not found.`);
    }

    await this.prisma.campusAsset.delete({ where: { id: existing.id } });

    await this.auditService.createAuditLog({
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

    return { deleted: true, assetId: rawAssetId };
  }
}
