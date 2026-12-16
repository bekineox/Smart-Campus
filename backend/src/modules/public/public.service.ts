import { randomBytes } from 'node:crypto';
import {
  BadRequestException,
  Injectable,
  NotFoundException,
  ServiceUnavailableException,
} from '@nestjs/common';
import {
  parseLocationHierarchy,
  type PublicUnionIntakeDto,
} from '@smart-campus/shared';
import { isDatabaseConnectionError } from '../../common/utils/db-errors';
import { PrismaService } from '../../prisma/prisma.service';
import { IssueDiscoveryService } from '../issues/issue-discovery.service';

const OVERVIEW_CACHE_TTL_MS = 15_000;
const UNION_CONTENT_CACHE_TTL_MS = 60_000;

export interface OverviewPayload {
  hasLiveData: boolean;
  stats: {
    openCount: number;
    resolvedCount: number;
    teamsCount: number;
    avgResponseLabel: string;
  };
  categories: Array<{ value: string; label: string }>;
  issues: Array<{
    id: string;
    title: string;
    description: string;
    category: string;
    categoryLabel: string;
    status: string;
    priority: string;
    location: string;
    supportVotesCount: number;
    affectedStudentsCount: number;
    createdAt: string;
    updatedAt: string;
  }>;
  advisories: Array<{
    id: string;
    title: string;
    message: string;
    severity: string;
    audience: string;
    pinBanner: boolean;
    departmentName: string | null;
    createdAt: string;
    expiresAt: string | null;
  }>;
}

@Injectable()
export class PublicService {
  private cachedOverview: { data: OverviewPayload; expiresAt: number } | null = null;
  private inFlightOverview: Promise<OverviewPayload> | null = null;
  private cachedUnionContent = new Map<
    string,
    { data: Record<string, unknown>; expiresAt: number }
  >();
  private inFlightUnionContent = new Map<string, Promise<Record<string, unknown>>>();

  invalidateUnionContentCache(): void {
    this.cachedUnionContent.clear();
    this.inFlightUnionContent.clear();
  }

  constructor(
    private readonly prisma: PrismaService,
    private readonly discoveryService: IssueDiscoveryService,
  ) {}

  private formatDurationCompact(ms: number): string {
    if (!Number.isFinite(ms) || ms <= 0) return '18m';
    const mins = Math.round(ms / 60000);
    if (mins < 60) return `${Math.max(1, mins)}m`;
    const hours = Math.round(mins / 60);
    if (hours < 48) return `${hours}h`;
    const days = Math.round(hours / 24);
    return `${days}d`;
  }

  private async fetchOverviewPayload(): Promise<OverviewPayload> {
    const now = new Date();

    const [openCount, resolvedCount] = await Promise.all([
      this.prisma.issue.count({
        where: { status: { notIn: ['RESOLVED', 'REJECTED'] } },
      }),
      this.prisma.issue.count({ where: { status: 'RESOLVED' } }),
    ]);

    const [recentIssues, resolvedSample] = await Promise.all([
      this.prisma.issue.findMany({
        where: { status: { not: 'REJECTED' } },
        select: {
          id: true,
          title: true,
          description: true,
          category: true,
          status: true,
          priority: true,
          location: true,
          supportVotesCount: true,
          affectedStudentsCount: true,
          createdAt: true,
          updatedAt: true,
          assignedDepartment: { select: { name: true } },
        },
        orderBy: { updatedAt: 'desc' },
        take: 12,
      }),
      this.prisma.issue.findMany({
        where: { status: 'RESOLVED' },
        select: { createdAt: true, updatedAt: true },
        orderBy: { updatedAt: 'desc' },
        take: 40,
      }),
    ]);

    const categoryCatalog = await this.discoveryService.listDynamicCategories();

    const activeAdvisories = await this.prisma.campusAdvisory
      .findMany({
        where: {
          isActive: true,
          audience: { in: ['ALL', 'STUDENTS'] },
          OR: [{ expiresAt: null }, { expiresAt: { gt: now } }],
        },
        select: {
          id: true,
          title: true,
          message: true,
          severity: true,
          audience: true,
          pinBanner: true,
          createdAt: true,
          expiresAt: true,
          department: { select: { name: true } },
        },
        orderBy: [{ pinBanner: 'desc' }, { severity: 'desc' }, { createdAt: 'desc' }],
        take: 6,
      })
      .catch(() => []);

    const durationsMs = resolvedSample
      .map((item) => item.updatedAt.getTime() - item.createdAt.getTime())
      .filter((ms) => ms > 0)
      .sort((a, b) => a - b);

    const medianMs =
      durationsMs.length > 0
        ? durationsMs[Math.floor(durationsMs.length / 2)]
        : 18 * 60 * 1000;

    const categoryLabelMap = new Map(
      categoryCatalog.categories.map((cat) => [cat.value, cat.label]),
    );

    const publicIssues = recentIssues.map((issue) => ({
      id: issue.id,
      title: issue.title,
      description: issue.description,
      category: issue.category,
      categoryLabel:
        issue.assignedDepartment?.name ||
        categoryLabelMap.get(issue.category) ||
        issue.category,
      status: issue.status,
      priority: issue.priority,
      location: parseLocationHierarchy(issue.location).building || issue.location,
      supportVotesCount: issue.supportVotesCount,
      affectedStudentsCount: issue.affectedStudentsCount,
      createdAt: issue.createdAt.toISOString(),
      updatedAt: issue.updatedAt.toISOString(),
    }));

    const publicAdvisories = activeAdvisories.map((advisory) => ({
      id: advisory.id,
      title: advisory.title,
      message: advisory.message,
      severity: advisory.severity,
      audience: advisory.audience,
      pinBanner: advisory.pinBanner,
      departmentName: advisory.department?.name ?? null,
      createdAt: advisory.createdAt.toISOString(),
      expiresAt: advisory.expiresAt ? advisory.expiresAt.toISOString() : null,
    }));

    return {
      hasLiveData: openCount + resolvedCount > 0 || publicAdvisories.length > 0,
      stats: {
        openCount,
        resolvedCount,
        teamsCount: categoryCatalog.reportable.length,
        avgResponseLabel: this.formatDurationCompact(medianMs),
      },
      categories: categoryCatalog.reportable.map((cat) => ({
        value: cat.value,
        label: cat.label,
      })),
      issues: publicIssues,
      advisories: publicAdvisories,
    };
  }

  async getOverview(): Promise<{ payload: OverviewPayload; cacheControl: string }> {
    const isTestEnv = process.env.NODE_ENV === 'test';

    if (!isTestEnv && this.cachedOverview && Date.now() < this.cachedOverview.expiresAt) {
      return {
        payload: this.cachedOverview.data,
        cacheControl: 'public, max-age=10, stale-while-revalidate=30',
      };
    }

    try {
      let payload: OverviewPayload;
      if (isTestEnv) {
        payload = await this.fetchOverviewPayload();
      } else {
        if (!this.inFlightOverview) {
          this.inFlightOverview = this.fetchOverviewPayload().finally(() => {
            this.inFlightOverview = null;
          });
        }
        payload = await this.inFlightOverview;
        this.cachedOverview = {
          data: payload,
          expiresAt: Date.now() + OVERVIEW_CACHE_TTL_MS,
        };
      }

      return {
        payload,
        cacheControl: isTestEnv
          ? 'no-store'
          : 'public, max-age=10, stale-while-revalidate=30',
      };
    } catch (error) {
      const message = error instanceof Error ? error.message.split('\n')[0] : String(error);
      console.warn('Public overview fallback:', message);
      return {
        payload: {
          hasLiveData: false,
          stats: {
            openCount: 0,
            resolvedCount: 0,
            teamsCount: 0,
            avgResponseLabel: '18m',
          },
          categories: [],
          issues: [],
          advisories: [],
        },
        cacheControl: 'no-store',
      };
    }
  }

  private async fetchUnionContentPayload(cleanPageKey?: string) {
    const [blocks, news, leaders, activities, clubs, opportunities] = await Promise.all([
      this.prisma.unionPageBlock.findMany({
        where: cleanPageKey ? { pageKey: cleanPageKey } : undefined,
        orderBy: [{ pageKey: 'asc' }, { sectionKey: 'asc' }],
        select: {
          id: true,
          pageKey: true,
          sectionKey: true,
          eyebrow: true,
          headline: true,
          subheadline: true,
          body: true,
          ctaLabel: true,
          ctaHref: true,
          secondaryCtaLabel: true,
          secondaryCtaHref: true,
          imageUrl: true,
          imageAlt: true,
          metaJson: true,
        },
      }),
      this.prisma.unionNewsPost.findMany({
        where: { published: true },
        orderBy: [{ featured: 'desc' }, { publishedAt: 'desc' }],
        take: 30,
        select: {
          id: true,
          slug: true,
          title: true,
          summary: true,
          category: true,
          dateLabel: true,
          readTime: true,
          authorUnit: true,
          imageUrl: true,
          imageAlt: true,
          featured: true,
          takeaways: true,
          bodyParagraphs: true,
          publishedAt: true,
        },
      }),
      this.prisma.unionLeader.findMany({
        where: { isActive: true },
        orderBy: [{ displayOrder: 'asc' }, { createdAt: 'asc' }],
        take: 24,
        select: {
          id: true,
          name: true,
          roleTitle: true,
          campus: true,
          bio: true,
          photoUrl: true,
          displayOrder: true,
        },
      }),
      this.prisma.unionActivity.findMany({
        where: { published: true },
        orderBy: [{ featured: 'desc' }, { createdAt: 'desc' }],
        take: 30,
        select: {
          id: true,
          slug: true,
          title: true,
          shortTitle: true,
          summary: true,
          overviewParagraph: true,
          category: true,
          statusLabel: true,
          timeframe: true,
          dateRangeBucket: true,
          dateLabel: true,
          timeLabel: true,
          venue: true,
          campusLocation: true,
          organizer: true,
          contactEmail: true,
          participationModel: true,
          objectives: true,
          requirements: true,
          speakers: true,
          imageUrl: true,
          imageAlt: true,
          featured: true,
          displayMode: true,
          calendarMonthKey: true,
          calendarDay: true,
        },
      }),
      this.prisma.unionClub.findMany({
        where: { published: true },
        orderBy: [{ featured: 'desc' }, { name: 'asc' }],
        take: 40,
        select: {
          id: true,
          slug: true,
          name: true,
          category: true,
          department: true,
          statusLabel: true,
          meetingSchedule: true,
          memberCount: true,
          description: true,
          leadContact: true,
          imageUrl: true,
          imageAlt: true,
          featured: true,
          registrationOpen: true,
        },
      }),
      this.prisma.unionOpportunity.findMany({
        where: { published: true },
        orderBy: [{ createdAt: 'desc' }],
        take: 30,
        select: {
          id: true,
          slug: true,
          title: true,
          category: true,
          eligibility: true,
          sponsor: true,
          fundingOrStipend: true,
          deadlineLabel: true,
          statusLabel: true,
          summary: true,
          checklist: true,
          endorsementNote: true,
        },
      }),
    ]);

    return {
      hasLiveData: true,
      blocks,
      news,
      activities,
      clubs,
      leaders,
      opportunities,
    };
  }

  async getUnionContent(pageKey?: string) {
    const cleanPageKey = pageKey?.trim();
    const cacheKey = cleanPageKey || '__all__';
    const isTestEnv = process.env.NODE_ENV === 'test';

    if (!isTestEnv) {
      const cached = this.cachedUnionContent.get(cacheKey);
      if (cached && Date.now() < cached.expiresAt) {
        return cached.data;
      }
    }

    try {
      if (isTestEnv) {
        return await this.fetchUnionContentPayload(cleanPageKey);
      }

      let pending = this.inFlightUnionContent.get(cacheKey);
      if (!pending) {
        pending = this.fetchUnionContentPayload(cleanPageKey).finally(() => {
          this.inFlightUnionContent.delete(cacheKey);
        });
        this.inFlightUnionContent.set(cacheKey, pending);
      }

      const payload = await pending;
      this.cachedUnionContent.set(cacheKey, {
        data: payload,
        expiresAt: Date.now() + UNION_CONTENT_CACHE_TTL_MS,
      });
      return payload;
    } catch (error) {
      console.warn('Public union-content fallback:', error);
      return {
        hasLiveData: false,
        blocks: [],
        news: [],
        activities: [],
        clubs: [],
        leaders: [],
        opportunities: [],
      };
    }
  }

  async submitUnionIntake(input: PublicUnionIntakeDto) {
    try {
      if (input.kind === 'club-proposal') {
        const created = await this.prisma.unionClubProposal.create({
          data: {
            clubName: input.clubName,
            category: input.category,
            proposerName: input.proposerName,
            proposerEmail: input.proposerEmail.toLowerCase(),
            studentIdCode: input.studentIdCode.toUpperCase(),
            missionSummary: input.missionSummary,
          },
        });
        return { id: created.id, status: 'PENDING' };
      }

      if (input.kind === 'club-registration') {
        const club = await this.prisma.unionClub.findFirst({
          where: {
            OR: [{ id: input.clubIdOrSlug }, { slug: input.clubIdOrSlug }],
          },
          select: { id: true, slug: true, name: true, registrationOpen: true },
        });
        if (club && !club.registrationOpen) {
          throw new BadRequestException(
            'Membership registration is currently closed for this club.',
          );
        }

        const created = await this.prisma.unionClubRegistration.create({
          data: {
            clubId: club?.id ?? null,
            clubSlug: club?.slug ?? input.clubIdOrSlug,
            clubName: club?.name ?? input.clubName,
            studentName: input.studentName,
            studentIdCode: input.studentIdCode.toUpperCase(),
            department: input.department,
            yearLevel: input.yearLevel || '1st Year',
            phone: input.phone || null,
            email: input.email ? input.email.toLowerCase() : null,
            interestNote: input.interestNote || null,
          },
        });
        return {
          id: created.id,
          clubName: created.clubName,
          status: 'PENDING',
        };
      }

      if (input.kind === 'activity-registration') {
        const activity = await this.prisma.unionActivity.findFirst({
          where: {
            OR: [{ id: input.activitySlugOrId }, { slug: input.activitySlugOrId }],
          },
          select: { id: true, slug: true, title: true },
        });
        const cleanTitle = input.activityTitle?.trim();
        if (!activity && !cleanTitle) {
          throw new NotFoundException(
            'Activity is not registered in the live schedule yet.',
          );
        }

        const activitySlug = activity?.slug ?? input.activitySlugOrId;
        const activityTitle = activity?.title ?? cleanTitle!;
        const studentIdCode = input.studentIdCode.trim().toUpperCase();

        const existing = await this.prisma.unionActivityRegistration.findFirst({
          where: {
            studentIdCode,
            status: { not: 'CANCELLED' },
            ...(activity ? { activityId: activity.id } : { activitySlug }),
          },
          select: { id: true, activityTitle: true, status: true },
        });

        if (existing) {
          return {
            id: existing.id,
            activityTitle: existing.activityTitle,
            status: existing.status,
            alreadyRegistered: true,
          };
        }

        const created = await this.prisma.unionActivityRegistration.create({
          data: {
            activityId: activity?.id ?? null,
            activitySlug,
            activityTitle,
            studentName: input.studentName,
            studentIdCode,
            campus: input.campus,
            email: input.email ? input.email.toLowerCase() : null,
          },
        });
        return {
          id: created.id,
          activityTitle,
          status: 'REGISTERED',
          alreadyRegistered: false,
        };
      }

      if (input.kind === 'newsletter-subscribe') {
        const normalizedEmail = input.email.trim().toLowerCase();
        const source = input.source?.trim() || 'news-archive';
        const existing = await this.prisma.unionNewsletterSubscriber.findUnique({
          where: { email: normalizedEmail },
        });

        if (existing) {
          if (existing.status === 'SUBSCRIBED') {
            return {
              id: existing.id,
              email: existing.email,
              status: 'SUBSCRIBED',
              alreadySubscribed: true,
              unsubscribeToken: existing.unsubscribeToken,
            };
          }

          const reactivated = await this.prisma.unionNewsletterSubscriber.update({
            where: { id: existing.id },
            data: {
              status: 'SUBSCRIBED',
              source,
              subscribedAt: new Date(),
              unsubscribedAt: null,
              unsubscribeToken: randomBytes(24).toString('hex'),
            },
          });

          return {
            id: reactivated.id,
            email: reactivated.email,
            status: 'SUBSCRIBED',
            alreadySubscribed: false,
            reactivated: true,
            unsubscribeToken: reactivated.unsubscribeToken,
          };
        }

        const created = await this.prisma.unionNewsletterSubscriber.create({
          data: {
            email: normalizedEmail,
            status: 'SUBSCRIBED',
            source,
            unsubscribeToken: randomBytes(24).toString('hex'),
          },
        });

        return {
          id: created.id,
          email: created.email,
          status: 'SUBSCRIBED',
          alreadySubscribed: false,
          unsubscribeToken: created.unsubscribeToken,
        };
      }

      const opportunity = await this.prisma.unionOpportunity.findFirst({
        where: {
          OR: [{ id: input.opportunitySlugOrId }, { slug: input.opportunitySlugOrId }],
        },
        select: { id: true, slug: true, title: true },
      });
      const cleanTitle = input.opportunityTitle?.trim();
      if (!opportunity && !cleanTitle) {
        throw new NotFoundException(
          'Opportunity is not listed in the live database yet.',
        );
      }

      const opportunitySlug = opportunity?.slug ?? input.opportunitySlugOrId;
      const opportunityTitle = opportunity?.title ?? cleanTitle!;
      const studentIdCode = input.studentIdCode.trim().toUpperCase();

      const existing = await this.prisma.unionEndorsementRequest.findFirst({
        where: {
          studentIdCode,
          status: { not: 'REJECTED' },
          ...(opportunity ? { opportunityId: opportunity.id } : { opportunitySlug }),
        },
        select: { id: true, opportunityTitle: true, status: true },
      });

      if (existing) {
        return {
          id: existing.id,
          opportunityTitle: existing.opportunityTitle,
          status: existing.status,
          alreadyRequested: true,
        };
      }

      const created = await this.prisma.unionEndorsementRequest.create({
        data: {
          opportunityId: opportunity?.id ?? null,
          opportunitySlug,
          opportunityTitle,
          studentName: input.studentName,
          studentIdCode,
          campus: input.campus ?? null,
          notes: input.notes ?? null,
        },
      });
      return {
        id: created.id,
        opportunityTitle,
        status: 'PENDING',
        alreadyRequested: false,
      };
    } catch (error) {
      if (error instanceof NotFoundException || error instanceof BadRequestException) {
        throw error;
      }
      if (isDatabaseConnectionError(error)) {
        throw new ServiceUnavailableException(
          'Union database temporarily unavailable. Please retry shortly.',
        );
      }
      throw error;
    }
  }

  async unsubscribeNewsletter(token: string) {
    try {
      const existing = await this.prisma.unionNewsletterSubscriber.findUnique({
        where: { unsubscribeToken: token.trim() },
      });

      if (!existing) {
        throw new NotFoundException('Subscription link is invalid or expired.');
      }

      if (existing.status === 'UNSUBSCRIBED') {
        return {
          email: existing.email,
          status: 'UNSUBSCRIBED',
          alreadyUnsubscribed: true,
        };
      }

      const updated = await this.prisma.unionNewsletterSubscriber.update({
        where: { id: existing.id },
        data: {
          status: 'UNSUBSCRIBED',
          unsubscribedAt: new Date(),
        },
      });

      return {
        email: updated.email,
        status: 'UNSUBSCRIBED',
        alreadyUnsubscribed: false,
      };
    } catch (error) {
      if (error instanceof NotFoundException) {
        throw error;
      }
      if (isDatabaseConnectionError(error)) {
        throw new ServiceUnavailableException(
          'Union database temporarily unavailable. Please retry shortly.',
        );
      }
      throw error;
    }
  }
}
