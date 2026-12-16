import {
  BadRequestException,
  HttpException,
  Injectable,
  NotFoundException,
  Optional,
} from '@nestjs/common';
import type { Prisma } from '@prisma/client';
import type { Request } from 'express';
import {
  ActivityUpsertSchema,
  buildUnionSlug,
  ClubUpsertSchema,
  LeaderUpsertSchema,
  NewsPostUpsertSchema,
  OpportunityUpsertSchema,
  type AuthenticatedUser,
  type InboxReviewUpdateDto,
  type PageBlockUpsertDto,
  type UnionCmsResource,
} from '@smart-campus/shared';
import { AuditService } from '../../common/services/audit.service';
import { CloudinaryService } from '../../common/services/cloudinary.service';
import {
  validateMulterImageFile,
  validateMulterVideoFile,
  type UploadedFileLike,
} from '../../common/utils/upload-validation';
import { PrismaService } from '../../prisma/prisma.service';
import { PublicService } from '../public/public.service';

@Injectable()
export class UnionCmsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly cloudinaryService: CloudinaryService,
    private readonly auditService: AuditService,
    @Optional() private readonly publicService?: PublicService,
  ) {}

  private async cleanupReplacedMedia(
    oldPublicId?: string | null,
    nextPublicId?: string | null,
    resourceType: 'image' | 'video' = 'image',
  ) {
    if (
      oldPublicId &&
      oldPublicId !== nextPublicId &&
      this.cloudinaryService.isValidUnionMediaPublicId(oldPublicId)
    ) {
      await this.cloudinaryService.deleteAsset(oldPublicId, resourceType);
    }
  }

  async listBlocks(pageKey?: string) {
    const cleanPageKey = pageKey?.trim();
    const blocks = await this.prisma.unionPageBlock.findMany({
      where: cleanPageKey ? { pageKey: cleanPageKey } : undefined,
      orderBy: [{ pageKey: 'asc' }, { sectionKey: 'asc' }],
    });
    return { blocks };
  }

  async upsertBlock(
    user: AuthenticatedUser,
    data: PageBlockUpsertDto,
    req: Request,
  ) {
    const existing = await this.prisma.unionPageBlock.findUnique({
      where: {
        pageKey_sectionKey: { pageKey: data.pageKey, sectionKey: data.sectionKey },
      },
      select: { id: true, imagePublicId: true, metaJson: true },
    });

    const saved = await this.prisma.unionPageBlock.upsert({
      where: {
        pageKey_sectionKey: { pageKey: data.pageKey, sectionKey: data.sectionKey },
      },
      update: {
        eyebrow: data.eyebrow ?? null,
        headline: data.headline ?? null,
        subheadline: data.subheadline ?? null,
        body: data.body ?? null,
        ctaLabel: data.ctaLabel ?? null,
        ctaHref: data.ctaHref ?? null,
        secondaryCtaLabel: data.secondaryCtaLabel ?? null,
        secondaryCtaHref: data.secondaryCtaHref ?? null,
        imageUrl: data.imageUrl ?? null,
        imagePublicId: data.imagePublicId ?? null,
        imageAlt: data.imageAlt ?? null,
        metaJson: (data.metaJson ?? null) as Prisma.InputJsonValue,
        updatedById: user.id,
      },
      create: {
        pageKey: data.pageKey,
        sectionKey: data.sectionKey,
        eyebrow: data.eyebrow ?? null,
        headline: data.headline ?? null,
        subheadline: data.subheadline ?? null,
        body: data.body ?? null,
        ctaLabel: data.ctaLabel ?? null,
        ctaHref: data.ctaHref ?? null,
        secondaryCtaLabel: data.secondaryCtaLabel ?? null,
        secondaryCtaHref: data.secondaryCtaHref ?? null,
        imageUrl: data.imageUrl ?? null,
        imagePublicId: data.imagePublicId ?? null,
        imageAlt: data.imageAlt ?? null,
        metaJson: (data.metaJson ?? null) as Prisma.InputJsonValue,
        updatedById: user.id,
      },
    });

    await this.cleanupReplacedMedia(existing?.imagePublicId, data.imagePublicId);

    const prevMeta = (existing?.metaJson ?? null) as Record<string, unknown> | null;
    const prevVideoPublicId =
      typeof prevMeta?.videoPublicId === 'string' ? prevMeta.videoPublicId : null;
    const nextVideoPublicId =
      data.metaJson && typeof data.metaJson.videoPublicId === 'string'
        ? data.metaJson.videoPublicId
        : null;
    await this.cleanupReplacedMedia(prevVideoPublicId, nextVideoPublicId, 'video');

    await this.auditService.createAuditLog({
      req,
      actor: user,
      action: 'union.cms.block.upsert',
      targetType: 'UnionPageBlock',
      targetId: saved.id,
      metadata: { pageKey: data.pageKey, sectionKey: data.sectionKey },
    });

    this.publicService?.invalidateUnionContentCache();
    return { block: saved };
  }

  async deleteBlock(
    user: AuthenticatedUser,
    pageKey: string | undefined,
    sectionKey: string | undefined,
    req: Request,
  ) {
    const cleanPageKey = pageKey?.trim();
    const cleanSectionKey = sectionKey?.trim();
    if (!cleanPageKey || !cleanSectionKey) {
      throw new BadRequestException(
        'pageKey and sectionKey query parameters are required.',
      );
    }

    const existing = await this.prisma.unionPageBlock.findUnique({
      where: {
        pageKey_sectionKey: { pageKey: cleanPageKey, sectionKey: cleanSectionKey },
      },
      select: { id: true, imagePublicId: true, metaJson: true },
    });

    if (!existing) {
      throw new NotFoundException('Block not found');
    }

    await this.prisma.unionPageBlock.delete({ where: { id: existing.id } });
    await this.cleanupReplacedMedia(existing.imagePublicId, null);
    const meta = (existing.metaJson ?? null) as Record<string, unknown> | null;
    if (typeof meta?.videoPublicId === 'string') {
      await this.cleanupReplacedMedia(meta.videoPublicId, null, 'video');
    }

    await this.auditService.createAuditLog({
      req,
      actor: user,
      action: 'union.cms.block.reset',
      targetType: 'UnionPageBlock',
      targetId: existing.id,
      metadata: { pageKey: cleanPageKey, sectionKey: cleanSectionKey },
    });

    this.publicService?.invalidateUnionContentCache();
    return { deleted: true };
  }

  async getInbox() {
    const [
      clubProposals,
      clubRegistrations,
      endorsementRequests,
      activityRegistrations,
      newsletterSubscribers,
    ] = await Promise.all([
      this.prisma.unionClubProposal.findMany({
        orderBy: [{ createdAt: 'desc' }],
        take: 100,
      }),
      this.prisma.unionClubRegistration.findMany({
        orderBy: [{ createdAt: 'desc' }],
        take: 500,
      }),
      this.prisma.unionEndorsementRequest.findMany({
        orderBy: [{ createdAt: 'desc' }],
        include: { opportunity: { select: { title: true, slug: true } } },
        take: 100,
      }),
      this.prisma.unionActivityRegistration.findMany({
        orderBy: [{ createdAt: 'desc' }],
        include: {
          activity: { select: { title: true, slug: true, dateLabel: true } },
        },
        take: 100,
      }),
      this.prisma.unionNewsletterSubscriber.findMany({
        orderBy: [{ createdAt: 'desc' }],
        select: {
          id: true,
          email: true,
          status: true,
          source: true,
          subscribedAt: true,
          unsubscribedAt: true,
          createdAt: true,
          updatedAt: true,
        },
        take: 500,
      }),
    ]);

    return {
      clubProposals,
      clubRegistrations,
      endorsementRequests,
      activityRegistrations,
      newsletterSubscribers,
    };
  }

  async reviewInbox(
    user: AuthenticatedUser,
    data: InboxReviewUpdateDto,
    req: Request,
  ) {
    const { inboxType, id, status, reviewNotes } = data;

    if (inboxType === 'club-proposal') {
      const updated = await this.prisma.unionClubProposal.update({
        where: { id },
        data: {
          reviewStatus: status,
          ...(reviewNotes !== undefined ? { reviewNotes } : {}),
        },
      });
      await this.auditService.createAuditLog({
        req,
        actor: user,
        action: 'union.cms.proposal.review',
        targetType: 'UnionClubProposal',
        targetId: id,
        metadata: { status },
      });
      return { item: updated };
    }

    if (inboxType === 'club-registration') {
      const updated = await this.prisma.unionClubRegistration.update({
        where: { id },
        data: { status },
      });
      await this.auditService.createAuditLog({
        req,
        actor: user,
        action: 'union.cms.club_registration.review',
        targetType: 'UnionClubRegistration',
        targetId: id,
        metadata: { status },
      });
      return { item: updated };
    }

    if (inboxType === 'endorsement-request') {
      const updated = await this.prisma.unionEndorsementRequest.update({
        where: { id },
        data: {
          status,
          ...(reviewNotes !== undefined ? { notes: reviewNotes } : {}),
        },
      });
      await this.auditService.createAuditLog({
        req,
        actor: user,
        action: 'union.cms.endorsement.review',
        targetType: 'UnionEndorsementRequest',
        targetId: id,
        metadata: { status },
      });
      return { item: updated };
    }

    if (inboxType === 'newsletter-subscriber') {
      const nextStatus = status === 'UNSUBSCRIBED' ? 'UNSUBSCRIBED' : 'SUBSCRIBED';
      const updated = await this.prisma.unionNewsletterSubscriber.update({
        where: { id },
        data: {
          status: nextStatus,
          ...(nextStatus === 'UNSUBSCRIBED'
            ? { unsubscribedAt: new Date() }
            : { subscribedAt: new Date(), unsubscribedAt: null }),
        },
        select: {
          id: true,
          email: true,
          status: true,
          source: true,
          subscribedAt: true,
          unsubscribedAt: true,
          createdAt: true,
          updatedAt: true,
        },
      });
      await this.auditService.createAuditLog({
        req,
        actor: user,
        action: 'union.cms.newsletter_subscriber.review',
        targetType: 'UnionNewsletterSubscriber',
        targetId: id,
        metadata: { status: nextStatus },
      });
      return { item: updated };
    }

    const updated = await this.prisma.unionActivityRegistration.update({
      where: { id },
      data: { status },
    });
    await this.auditService.createAuditLog({
      req,
      actor: user,
      action: 'union.cms.registration.review',
      targetType: 'UnionActivityRegistration',
      targetId: id,
      metadata: { status },
    });
    return { item: updated };
  }

  async uploadMedia(
    user: AuthenticatedUser,
    file: UploadedFileLike | undefined,
    req: Request,
  ) {
    if (!file) {
      throw new BadRequestException('Union media image file is required.');
    }

    try {
      const buffer = validateMulterImageFile(file, {
        fieldName: 'Union media image',
      });
      const result = await this.cloudinaryService.uploadImageBuffer(
        buffer,
        'smart-campus/union',
      );

      await this.auditService.createAuditLog({
        req,
        actor: user,
        action: 'union.cms.media.upload',
        targetType: 'UnionMedia',
        targetId: result.publicId,
        metadata: { url: result.url },
      });

      return { url: result.url, publicId: result.publicId };
    } catch (error) {
      const resolved = this.cloudinaryService.resolveImageUploadError(
        error,
        'Failed to upload Union Studio photo',
      );
      if (resolved.status >= 500) {
        console.error('Union Studio media upload error:', error);
      }
      throw new HttpException({ message: resolved.message }, resolved.status);
    }
  }

  async createVideoUploadSignature(user: AuthenticatedUser, req: Request) {
    try {
      const signed = this.cloudinaryService.createSignedVideoUploadParams('smart-campus/union');
      await this.auditService.createAuditLog({
        req,
        actor: user,
        action: 'union.cms.video.signature',
        targetType: 'UnionMedia',
        targetId: signed.folder,
      });
      return signed;
    } catch (error) {
      const resolved = this.cloudinaryService.resolveImageUploadError(
        error,
        'Failed to initialize direct video upload',
      );
      throw new HttpException({ message: resolved.message }, resolved.status);
    }
  }

  async uploadVideoMedia(
    user: AuthenticatedUser,
    file: UploadedFileLike | undefined,
    req: Request,
  ) {
    if (!file) {
      throw new BadRequestException('Union media video file is required.');
    }

    try {
      const buffer = validateMulterVideoFile(file, {
        fieldName: 'Union hero video',
      });
      const result = await this.cloudinaryService.uploadVideoBuffer(
        buffer,
        'smart-campus/union',
      );

      await this.auditService.createAuditLog({
        req,
        actor: user,
        action: 'union.cms.video.upload',
        targetType: 'UnionMedia',
        targetId: result.publicId,
        metadata: { url: result.url },
      });

      return { url: result.url, publicId: result.publicId };
    } catch (error) {
      const resolved = this.cloudinaryService.resolveImageUploadError(
        error,
        'Failed to upload Union Studio video',
      );
      if (resolved.status >= 500) {
        console.error('Union Studio video upload error:', error);
      }
      throw new HttpException({ message: resolved.message }, resolved.status);
    }
  }

  async deleteMedia(
    user: AuthenticatedUser,
    body: { imageUrl?: unknown; publicId?: unknown } | undefined,
    req: Request,
  ) {
    const rawPublicId = typeof body?.publicId === 'string' ? body.publicId.trim() : '';
    const explicitPublicId = rawPublicId
      ? this.cloudinaryService.normalizeUnionMediaPublicId(rawPublicId)
      : null;
    if (rawPublicId && !explicitPublicId) {
      throw new BadRequestException(
        'Valid Union Studio asset URL or publicId is required.',
      );
    }

    const parsedFromUrl =
      typeof body?.imageUrl === 'string'
        ? this.cloudinaryService.extractUnionMediaPublicId(body.imageUrl.trim())
        : null;

    const publicId = explicitPublicId ?? parsedFromUrl;
    if (!publicId) {
      throw new BadRequestException(
        'Valid Union Studio asset URL or publicId is required.',
      );
    }

    await this.cloudinaryService.deleteImage(publicId);
    await this.auditService.createAuditLog({
      req,
      actor: user,
      action: 'union.cms.media.delete',
      targetType: 'UnionMedia',
      targetId: publicId,
    });

    return { deleted: true, publicId };
  }

  async listResource(resource: UnionCmsResource) {
    switch (resource) {
      case 'news':
        return this.prisma.unionNewsPost.findMany({
          orderBy: [{ featured: 'desc' }, { publishedAt: 'desc' }],
        });
      case 'activities':
        return this.prisma.unionActivity.findMany({
          orderBy: [{ featured: 'desc' }, { createdAt: 'desc' }],
          include: { _count: { select: { registrations: true } } },
        });
      case 'clubs':
        return this.prisma.unionClub.findMany({
          orderBy: [{ featured: 'desc' }, { name: 'asc' }],
          include: { _count: { select: { registrations: true } } },
        });
      case 'leaders':
        return this.prisma.unionLeader.findMany({
          orderBy: [{ displayOrder: 'asc' }, { createdAt: 'asc' }],
        });
      case 'opportunities':
        return this.prisma.unionOpportunity.findMany({
          orderBy: [{ createdAt: 'desc' }],
          include: { _count: { select: { endorsementRequests: true } } },
        });
    }
  }

  async saveResource(
    user: AuthenticatedUser,
    resource: UnionCmsResource,
    rawBody: unknown,
    req: Request,
  ): Promise<{ status: number; body: Record<string, unknown> }> {
    const actorId = user.id;
    let result: { status: number; body: Record<string, unknown> };

    switch (resource) {
      case 'news': {
        const parsed = NewsPostUpsertSchema.safeParse(rawBody);
        if (!parsed.success) {
          throw new BadRequestException({
            message: 'Validation failed',
            errors: parsed.error.issues,
          });
        }
        const d = parsed.data;
        const slug = buildUnionSlug(d.title, d.slug);
        if (d.id) {
          const prev = await this.prisma.unionNewsPost.findUnique({
            where: { id: d.id },
            select: { imagePublicId: true },
          });
          if (!prev) throw new NotFoundException('News post not found');
          const updated = await this.prisma.unionNewsPost.update({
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
          await this.cleanupReplacedMedia(prev.imagePublicId, d.imagePublicId);
          result = { status: 200, body: { item: updated } };
        } else {
          const created = await this.prisma.unionNewsPost.create({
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
          result = { status: 201, body: { item: created } };
        }
        break;
      }

      case 'activities': {
        const parsed = ActivityUpsertSchema.safeParse(rawBody);
        if (!parsed.success) {
          throw new BadRequestException({
            message: 'Validation failed',
            errors: parsed.error.issues,
          });
        }
        const d = parsed.data;
        const slug = buildUnionSlug(d.title, d.slug);
        const scheduleValue = (d.scheduleJson ?? []) as Prisma.InputJsonValue;
        if (d.id) {
          const prev = await this.prisma.unionActivity.findUnique({
            where: { id: d.id },
            select: { imagePublicId: true },
          });
          if (!prev) throw new NotFoundException('Activity not found');
          const updated = await this.prisma.unionActivity.update({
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
          await this.cleanupReplacedMedia(prev.imagePublicId, d.imagePublicId);
          result = { status: 200, body: { item: updated } };
        } else {
          const created = await this.prisma.unionActivity.create({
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
          result = { status: 201, body: { item: created } };
        }
        break;
      }

      case 'clubs': {
        const parsed = ClubUpsertSchema.safeParse(rawBody);
        if (!parsed.success) {
          throw new BadRequestException({
            message: 'Validation failed',
            errors: parsed.error.issues,
          });
        }
        const d = parsed.data;
        const slug = buildUnionSlug(d.name, d.slug);
        if (d.id) {
          const prev = await this.prisma.unionClub.findUnique({
            where: { id: d.id },
            select: { imagePublicId: true },
          });
          if (!prev) throw new NotFoundException('Club not found');
          const updated = await this.prisma.unionClub.update({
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
              registrationOpen: d.registrationOpen,
            },
          });
          await this.cleanupReplacedMedia(prev.imagePublicId, d.imagePublicId);
          result = { status: 200, body: { item: updated } };
        } else {
          const created = await this.prisma.unionClub.create({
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
              registrationOpen: d.registrationOpen,
              createdById: actorId,
            },
          });
          result = { status: 201, body: { item: created } };
        }
        break;
      }

      case 'leaders': {
        const parsed = LeaderUpsertSchema.safeParse(rawBody);
        if (!parsed.success) {
          throw new BadRequestException({
            message: 'Validation failed',
            errors: parsed.error.issues,
          });
        }
        const d = parsed.data;
        if (d.id) {
          const prev = await this.prisma.unionLeader.findUnique({
            where: { id: d.id },
            select: { photoPublicId: true },
          });
          if (!prev) throw new NotFoundException('Leader record not found');
          const updated = await this.prisma.unionLeader.update({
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
          await this.cleanupReplacedMedia(prev.photoPublicId, d.photoPublicId);
          result = { status: 200, body: { item: updated } };
        } else {
          const created = await this.prisma.unionLeader.create({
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
          result = { status: 201, body: { item: created } };
        }
        break;
      }

      case 'opportunities': {
        const parsed = OpportunityUpsertSchema.safeParse(rawBody);
        if (!parsed.success) {
          throw new BadRequestException({
            message: 'Validation failed',
            errors: parsed.error.issues,
          });
        }
        const d = parsed.data;
        const slug = buildUnionSlug(d.title, d.slug);
        if (d.id) {
          const prev = await this.prisma.unionOpportunity.findUnique({
            where: { id: d.id },
            select: { id: true },
          });
          if (!prev) throw new NotFoundException('Opportunity not found');
          const updated = await this.prisma.unionOpportunity.update({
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
          result = { status: 200, body: { item: updated } };
        } else {
          const created = await this.prisma.unionOpportunity.create({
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
          result = { status: 201, body: { item: created } };
        }
        break;
      }
    }

    const itemId =
      typeof (result.body.item as { id?: unknown } | undefined)?.id === 'string'
        ? (result.body.item as { id: string }).id
        : undefined;
    await this.auditService.createAuditLog({
      req,
      actor: user,
      action: `union.cms.${resource}.${result.status === 201 ? 'create' : 'update'}`,
      targetType: `Union_${resource}`,
      targetId: itemId,
    });

    this.publicService?.invalidateUnionContentCache();
    return result;
  }

  async deleteResource(
    user: AuthenticatedUser,
    resource: UnionCmsResource,
    id: string,
    req: Request,
  ) {
    switch (resource) {
      case 'news': {
        const existing = await this.prisma.unionNewsPost.findUnique({
          where: { id },
          select: { id: true, imagePublicId: true },
        });
        if (!existing) throw new NotFoundException('News post not found');
        await this.prisma.unionNewsPost.delete({ where: { id } });
        await this.cleanupReplacedMedia(existing.imagePublicId, null);
        break;
      }
      case 'activities': {
        const existing = await this.prisma.unionActivity.findUnique({
          where: { id },
          select: { id: true, imagePublicId: true },
        });
        if (!existing) throw new NotFoundException('Activity not found');
        await this.prisma.unionActivity.delete({ where: { id } });
        await this.cleanupReplacedMedia(existing.imagePublicId, null);
        break;
      }
      case 'clubs': {
        const existing = await this.prisma.unionClub.findUnique({
          where: { id },
          select: { id: true, imagePublicId: true },
        });
        if (!existing) throw new NotFoundException('Club not found');
        await this.prisma.unionClub.delete({ where: { id } });
        await this.cleanupReplacedMedia(existing.imagePublicId, null);
        break;
      }
      case 'leaders': {
        const existing = await this.prisma.unionLeader.findUnique({
          where: { id },
          select: { id: true, photoPublicId: true },
        });
        if (!existing) throw new NotFoundException('Leader record not found');
        await this.prisma.unionLeader.delete({ where: { id } });
        await this.cleanupReplacedMedia(existing.photoPublicId, null);
        break;
      }
      case 'opportunities': {
        const existing = await this.prisma.unionOpportunity.findUnique({
          where: { id },
          select: { id: true },
        });
        if (!existing) throw new NotFoundException('Opportunity not found');
        await this.prisma.unionOpportunity.delete({ where: { id } });
        break;
      }
    }

    await this.auditService.createAuditLog({
      req,
      actor: user,
      action: `union.cms.${resource}.delete`,
      targetType: `Union_${resource}`,
      targetId: id,
    });

    this.publicService?.invalidateUnionContentCache();
    return { deleted: true, id };
  }
}
