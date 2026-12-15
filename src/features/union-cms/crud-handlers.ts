import type { Prisma } from '@prisma/client';
import { prisma } from '@/lib/prisma';
import { deleteImage } from '@/lib/cloudinary';
import { buildUnionSlug } from './auth';
import {
  ActivityUpsertSchema,
  ClubUpsertSchema,
  LeaderUpsertSchema,
  NewsPostUpsertSchema,
  OpportunityUpsertSchema,
} from './schemas';

export const UNION_CMS_RESOURCES = [
  'news',
  'activities',
  'clubs',
  'leaders',
  'opportunities',
] as const;

export type UnionCmsResource = (typeof UNION_CMS_RESOURCES)[number];

export function isUnionCmsResource(value: string): value is UnionCmsResource {
  return (UNION_CMS_RESOURCES as readonly string[]).includes(value);
}

async function cleanupReplacedMedia(oldPublicId?: string | null, nextPublicId?: string | null) {
  if (
    oldPublicId &&
    oldPublicId !== nextPublicId &&
    oldPublicId.startsWith('smart-campus/union/')
  ) {
    await deleteImage(oldPublicId);
  }
}

export async function listUnionResource(resource: UnionCmsResource) {
  switch (resource) {
    case 'news':
      return prisma.unionNewsPost.findMany({
        orderBy: [{ featured: 'desc' }, { publishedAt: 'desc' }],
      });
    case 'activities':
      return prisma.unionActivity.findMany({
        orderBy: [{ featured: 'desc' }, { createdAt: 'desc' }],
        include: { _count: { select: { registrations: true } } },
      });
    case 'clubs':
      return prisma.unionClub.findMany({
        orderBy: [{ featured: 'desc' }, { name: 'asc' }],
      });
    case 'leaders':
      return prisma.unionLeader.findMany({
        orderBy: [{ displayOrder: 'asc' }, { createdAt: 'asc' }],
      });
    case 'opportunities':
      return prisma.unionOpportunity.findMany({
        orderBy: [{ createdAt: 'desc' }],
        include: { _count: { select: { endorsementRequests: true } } },
      });
  }
}

export async function saveUnionResource(
  resource: UnionCmsResource,
  rawBody: unknown,
  actorId: string
): Promise<{ status: number; body: Record<string, unknown> }> {
  switch (resource) {
    case 'news': {
      const parsed = NewsPostUpsertSchema.safeParse(rawBody);
      if (!parsed.success) {
        return { status: 400, body: { message: 'Validation failed', errors: parsed.error.errors } };
      }
      const d = parsed.data;
      const slug = buildUnionSlug(d.title, d.slug);
      if (d.id) {
        const prev = await prisma.unionNewsPost.findUnique({
          where: { id: d.id },
          select: { imagePublicId: true },
        });
        if (!prev) return { status: 404, body: { message: 'News post not found' } };
        const updated = await prisma.unionNewsPost.update({
          where: { id: d.id },
          data: {
            slug,
            title: d.title,
            summary: d.summary,
            category: d.category,
            dateLabel: d.dateLabel,
            readTime: d.readTime,
            authorUnit: d.authorUnit,
            imageUrl: d.imageUrl,
            imagePublicId: d.imagePublicId ?? null,
            imageAlt: d.imageAlt,
            featured: d.featured,
            published: d.published,
            takeaways: d.takeaways,
            bodyParagraphs: d.bodyParagraphs,
          },
        });
        await cleanupReplacedMedia(prev.imagePublicId, d.imagePublicId);
        return { status: 200, body: { item: updated } };
      }
      const created = await prisma.unionNewsPost.create({
        data: {
          slug,
          title: d.title,
          summary: d.summary,
          category: d.category,
          dateLabel: d.dateLabel,
          readTime: d.readTime,
          authorUnit: d.authorUnit,
          imageUrl: d.imageUrl,
          imagePublicId: d.imagePublicId ?? null,
          imageAlt: d.imageAlt,
          featured: d.featured,
          published: d.published,
          takeaways: d.takeaways,
          bodyParagraphs: d.bodyParagraphs,
          createdById: actorId,
        },
      });
      return { status: 201, body: { item: created } };
    }

    case 'activities': {
      const parsed = ActivityUpsertSchema.safeParse(rawBody);
      if (!parsed.success) {
        return { status: 400, body: { message: 'Validation failed', errors: parsed.error.errors } };
      }
      const d = parsed.data;
      const slug = buildUnionSlug(d.title, d.slug);
      const scheduleValue = (d.scheduleJson ?? []) as Prisma.InputJsonValue;
      if (d.id) {
        const prev = await prisma.unionActivity.findUnique({
          where: { id: d.id },
          select: { imagePublicId: true },
        });
        if (!prev) return { status: 404, body: { message: 'Activity not found' } };
        const updated = await prisma.unionActivity.update({
          where: { id: d.id },
          data: {
            slug,
            title: d.title,
            shortTitle: d.shortTitle,
            summary: d.summary,
            overviewParagraph: d.overviewParagraph,
            category: d.category,
            statusLabel: d.statusLabel,
            timeframe: d.timeframe,
            dateRangeBucket: d.dateRangeBucket,
            dateLabel: d.dateLabel,
            timeLabel: d.timeLabel,
            venue: d.venue,
            campusLocation: d.campusLocation,
            organizer: d.organizer,
            contactEmail: d.contactEmail,
            participationModel: d.participationModel,
            objectives: d.objectives,
            requirements: d.requirements,
            speakers: d.speakers,
            imageUrl: d.imageUrl,
            imagePublicId: d.imagePublicId ?? null,
            imageAlt: d.imageAlt,
            featured: d.featured,
            displayMode: d.displayMode,
            calendarMonthKey: d.calendarMonthKey ?? null,
            calendarDay: d.calendarDay ?? null,
            scheduleJson: scheduleValue,
            published: d.published,
          },
        });
        await cleanupReplacedMedia(prev.imagePublicId, d.imagePublicId);
        return { status: 200, body: { item: updated } };
      }
      const created = await prisma.unionActivity.create({
        data: {
          slug,
          title: d.title,
          shortTitle: d.shortTitle,
          summary: d.summary,
          overviewParagraph: d.overviewParagraph,
          category: d.category,
          statusLabel: d.statusLabel,
          timeframe: d.timeframe,
          dateRangeBucket: d.dateRangeBucket,
          dateLabel: d.dateLabel,
          timeLabel: d.timeLabel,
          venue: d.venue,
          campusLocation: d.campusLocation,
          organizer: d.organizer,
          contactEmail: d.contactEmail,
          participationModel: d.participationModel,
          objectives: d.objectives,
          requirements: d.requirements,
          speakers: d.speakers,
          imageUrl: d.imageUrl,
          imagePublicId: d.imagePublicId ?? null,
          imageAlt: d.imageAlt,
          featured: d.featured,
          displayMode: d.displayMode,
          calendarMonthKey: d.calendarMonthKey ?? null,
          calendarDay: d.calendarDay ?? null,
          scheduleJson: scheduleValue,
          published: d.published,
          createdById: actorId,
        },
      });
      return { status: 201, body: { item: created } };
    }

    case 'clubs': {
      const parsed = ClubUpsertSchema.safeParse(rawBody);
      if (!parsed.success) {
        return { status: 400, body: { message: 'Validation failed', errors: parsed.error.errors } };
      }
      const d = parsed.data;
      const slug = buildUnionSlug(d.name, d.slug);
      if (d.id) {
        const prev = await prisma.unionClub.findUnique({
          where: { id: d.id },
          select: { imagePublicId: true },
        });
        if (!prev) return { status: 404, body: { message: 'Club not found' } };
        const updated = await prisma.unionClub.update({
          where: { id: d.id },
          data: {
            slug,
            name: d.name,
            category: d.category,
            department: d.department,
            statusLabel: d.statusLabel,
            meetingSchedule: d.meetingSchedule,
            memberCount: d.memberCount,
            description: d.description,
            leadContact: d.leadContact,
            imageUrl: d.imageUrl,
            imagePublicId: d.imagePublicId ?? null,
            imageAlt: d.imageAlt,
            featured: d.featured,
            published: d.published,
          },
        });
        await cleanupReplacedMedia(prev.imagePublicId, d.imagePublicId);
        return { status: 200, body: { item: updated } };
      }
      const created = await prisma.unionClub.create({
        data: {
          slug,
          name: d.name,
          category: d.category,
          department: d.department,
          statusLabel: d.statusLabel,
          meetingSchedule: d.meetingSchedule,
          memberCount: d.memberCount,
          description: d.description,
          leadContact: d.leadContact,
          imageUrl: d.imageUrl,
          imagePublicId: d.imagePublicId ?? null,
          imageAlt: d.imageAlt,
          featured: d.featured,
          published: d.published,
          createdById: actorId,
        },
      });
      return { status: 201, body: { item: created } };
    }

    case 'leaders': {
      const parsed = LeaderUpsertSchema.safeParse(rawBody);
      if (!parsed.success) {
        return { status: 400, body: { message: 'Validation failed', errors: parsed.error.errors } };
      }
      const d = parsed.data;
      if (d.id) {
        const prev = await prisma.unionLeader.findUnique({
          where: { id: d.id },
          select: { photoPublicId: true },
        });
        if (!prev) return { status: 404, body: { message: 'Leader record not found' } };
        const updated = await prisma.unionLeader.update({
          where: { id: d.id },
          data: {
            name: d.name,
            roleTitle: d.roleTitle,
            campus: d.campus,
            bio: d.bio,
            photoUrl: d.photoUrl,
            photoPublicId: d.photoPublicId ?? null,
            displayOrder: d.displayOrder,
            isActive: d.isActive,
          },
        });
        await cleanupReplacedMedia(prev.photoPublicId, d.photoPublicId);
        return { status: 200, body: { item: updated } };
      }
      const created = await prisma.unionLeader.create({
        data: {
          name: d.name,
          roleTitle: d.roleTitle,
          campus: d.campus,
          bio: d.bio,
          photoUrl: d.photoUrl,
          photoPublicId: d.photoPublicId ?? null,
          displayOrder: d.displayOrder,
          isActive: d.isActive,
          createdById: actorId,
        },
      });
      return { status: 201, body: { item: created } };
    }

    case 'opportunities': {
      const parsed = OpportunityUpsertSchema.safeParse(rawBody);
      if (!parsed.success) {
        return { status: 400, body: { message: 'Validation failed', errors: parsed.error.errors } };
      }
      const d = parsed.data;
      const slug = buildUnionSlug(d.title, d.slug);
      if (d.id) {
        const prev = await prisma.unionOpportunity.findUnique({
          where: { id: d.id },
          select: { id: true },
        });
        if (!prev) return { status: 404, body: { message: 'Opportunity not found' } };
        const updated = await prisma.unionOpportunity.update({
          where: { id: d.id },
          data: {
            slug,
            title: d.title,
            category: d.category,
            eligibility: d.eligibility,
            sponsor: d.sponsor,
            fundingOrStipend: d.fundingOrStipend,
            deadlineLabel: d.deadlineLabel,
            statusLabel: d.statusLabel,
            summary: d.summary,
            checklist: d.checklist,
            endorsementNote: d.endorsementNote,
            published: d.published,
          },
        });
        return { status: 200, body: { item: updated } };
      }
      const created = await prisma.unionOpportunity.create({
        data: {
          slug,
          title: d.title,
          category: d.category,
          eligibility: d.eligibility,
          sponsor: d.sponsor,
          fundingOrStipend: d.fundingOrStipend,
          deadlineLabel: d.deadlineLabel,
          statusLabel: d.statusLabel,
          summary: d.summary,
          checklist: d.checklist,
          endorsementNote: d.endorsementNote,
          published: d.published,
          createdById: actorId,
        },
      });
      return { status: 201, body: { item: created } };
    }
  }
}

export async function deleteUnionResource(
  resource: UnionCmsResource,
  id: string
): Promise<{ status: number; body: Record<string, unknown> }> {
  switch (resource) {
    case 'news': {
      const existing = await prisma.unionNewsPost.findUnique({
        where: { id },
        select: { id: true, imagePublicId: true },
      });
      if (!existing) return { status: 404, body: { message: 'News post not found' } };
      await prisma.unionNewsPost.delete({ where: { id } });
      await cleanupReplacedMedia(existing.imagePublicId, null);
      return { status: 200, body: { deleted: true, id } };
    }
    case 'activities': {
      const existing = await prisma.unionActivity.findUnique({
        where: { id },
        select: { id: true, imagePublicId: true },
      });
      if (!existing) return { status: 404, body: { message: 'Activity not found' } };
      await prisma.unionActivity.delete({ where: { id } });
      await cleanupReplacedMedia(existing.imagePublicId, null);
      return { status: 200, body: { deleted: true, id } };
    }
    case 'clubs': {
      const existing = await prisma.unionClub.findUnique({
        where: { id },
        select: { id: true, imagePublicId: true },
      });
      if (!existing) return { status: 404, body: { message: 'Club not found' } };
      await prisma.unionClub.delete({ where: { id } });
      await cleanupReplacedMedia(existing.imagePublicId, null);
      return { status: 200, body: { deleted: true, id } };
    }
    case 'leaders': {
      const existing = await prisma.unionLeader.findUnique({
        where: { id },
        select: { id: true, photoPublicId: true },
      });
      if (!existing) return { status: 404, body: { message: 'Leader record not found' } };
      await prisma.unionLeader.delete({ where: { id } });
      await cleanupReplacedMedia(existing.photoPublicId, null);
      return { status: 200, body: { deleted: true, id } };
    }
    case 'opportunities': {
      const existing = await prisma.unionOpportunity.findUnique({
        where: { id },
        select: { id: true },
      });
      if (!existing) return { status: 404, body: { message: 'Opportunity not found' } };
      await prisma.unionOpportunity.delete({ where: { id } });
      return { status: 200, body: { deleted: true, id } };
    }
  }
}
