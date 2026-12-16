'use client';

import React, { createContext, useContext, useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityCategory,
  ActivityStatus,
  CalendarMonthKey,
  CampusActivityItem,
} from './activities-data';
import { CLUB_DIRECTORY_CATEGORIES, type StudentOrgProfile } from './clubs-data';
import { NewsArticleItem, NewsCategory } from './news-data';
import { EligibilityLevel, OpportunityCategory, StudentOpportunityItem } from './services-data';

export interface LiveBlockMetaItem {
  id: string;
  title: string;
  subtitle?: string;
  description?: string;
  href?: string;
  imageUrl?: string;
  imageAlt?: string;
  tag?: string;
}

export interface LiveBlockMeta {
  caption?: string;
  missionText?: string;
  visionText?: string;
  secondaryBody?: string;
  secondaryImageUrl?: string;
  secondaryImageAlt?: string;
  secondaryImageCaption?: string;
  primaryImageCaption?: string;
  calloutTitle?: string;
  calloutDescription?: string;
  tag?: string;
  subtitle?: string;
  bannerEnabled?: boolean;
  bannerText?: string;
  bannerHref?: string;
  videoUrl?: string;
  videoPublicId?: string | null;
  items?: LiveBlockMetaItem[];
}

export interface LivePageBlock {
  id: string;
  pageKey: string;
  sectionKey: string;
  eyebrow: string | null;
  headline: string | null;
  subheadline: string | null;
  body: string | null;
  ctaLabel: string | null;
  ctaHref: string | null;
  secondaryCtaLabel: string | null;
  secondaryCtaHref: string | null;
  imageUrl: string | null;
  imageAlt: string | null;
  metaJson?: Record<string, unknown> | null;
}

export interface LiveNewsRecord {
  id: string;
  slug: string;
  title: string;
  summary: string;
  category: string;
  dateLabel: string;
  readTime: string;
  authorUnit: string;
  imageUrl: string;
  imageAlt: string;
  featured: boolean;
  takeaways: string[];
  bodyParagraphs: string[];
  publishedAt: string;
}

export interface LiveActivityRecord {
  id: string;
  slug: string;
  title: string;
  shortTitle: string;
  summary: string;
  overviewParagraph: string;
  category: string;
  statusLabel: string;
  timeframe: string;
  dateRangeBucket: string;
  dateLabel: string;
  timeLabel: string;
  venue: string;
  campusLocation: string;
  organizer: string;
  contactEmail: string;
  participationModel: string;
  objectives: string;
  requirements: string;
  speakers: string;
  imageUrl: string;
  imageAlt: string;
  featured: boolean;
  displayMode: string;
  calendarMonthKey?: string | null;
  calendarDay?: number | null;
}

export interface LiveClubRecord {
  id: string;
  slug: string;
  name: string;
  category: string;
  department: string;
  statusLabel: string;
  meetingSchedule: string;
  memberCount: number;
  description: string;
  leadContact: string;
  imageUrl: string;
  imageAlt: string;
  featured: boolean;
  registrationOpen?: boolean;
}

export interface LiveLeaderRecord {
  id: string;
  name: string;
  roleTitle: string;
  campus: string;
  bio: string;
  photoUrl: string;
  displayOrder: number;
}

export interface LiveOpportunityRecord {
  id: string;
  slug: string;
  title: string;
  category: string;
  eligibility: string;
  sponsor: string;
  fundingOrStipend: string;
  deadlineLabel: string;
  statusLabel: string;
  summary: string;
  checklist: string[];
  endorsementNote: string;
}

export interface UnionContentState {
  hasLiveData: boolean;
  blocks: readonly LivePageBlock[];
  news: readonly LiveNewsRecord[];
  activities: readonly LiveActivityRecord[];
  clubs: readonly LiveClubRecord[];
  leaders: readonly LiveLeaderRecord[];
  opportunities: readonly LiveOpportunityRecord[];
}

const DEFAULT_STATE: UnionContentState = {
  hasLiveData: false,
  blocks: [],
  news: [],
  activities: [],
  clubs: [],
  leaders: [],
  opportunities: [],
};

const UNION_CONTENT_CACHE_KEY = 'amu_union_content_cache_v1';
const UNION_CONTENT_CACHE_TTL_MS = 5 * 60 * 1000;

export function optimizeCloudinaryImageUrl(rawUrl: string | null | undefined, maxWidth = 1600): string {
  const clean = typeof rawUrl === 'string' ? rawUrl.trim() : '';
  if (!clean) return '';
  const marker = '/image/upload/';
  if (!clean.includes('res.cloudinary.com') || !clean.includes(marker)) {
    return clean;
  }
  const idx = clean.indexOf(marker);
  const prefix = clean.slice(0, idx);
  const rest = clean.slice(idx + marker.length);
  // Only transform real versioned Cloudinary upload URLs (/v123456/...) that do not already declare transforms
  if (!/^v\d+\//.test(rest) || /^[^/]*(f_|q_|w_|c_)/i.test(rest)) {
    return clean;
  }
  return `${prefix}${marker}f_auto,q_auto:good,c_limit,w_${maxWidth}/${rest}`;
}

function optimizeBlock(block: LivePageBlock): LivePageBlock {
  const meta = block.metaJson && typeof block.metaJson === 'object' ? { ...block.metaJson } : block.metaJson;
  if (meta && typeof meta === 'object') {
    const rawMeta = meta as Record<string, unknown>;
    if (typeof rawMeta.secondaryImageUrl === 'string') {
      rawMeta.secondaryImageUrl = optimizeCloudinaryImageUrl(rawMeta.secondaryImageUrl, 1400);
    }
    if (Array.isArray(rawMeta.items)) {
      rawMeta.items = rawMeta.items.map((item) => {
        if (!item || typeof item !== 'object') return item;
        const rec = item as Record<string, unknown>;
        return typeof rec.imageUrl === 'string'
          ? { ...rec, imageUrl: optimizeCloudinaryImageUrl(rec.imageUrl, 900) }
          : rec;
      });
    }
  }
  return {
    ...block,
    imageUrl: block.imageUrl ? optimizeCloudinaryImageUrl(block.imageUrl, 1600) : block.imageUrl,
    metaJson: meta,
  };
}

export function normalizeUnionContentState(
  payload: Partial<UnionContentState> | null | undefined
): UnionContentState {
  if (!payload || !payload.hasLiveData) return DEFAULT_STATE;
  return {
    hasLiveData: true,
    blocks: Array.isArray(payload.blocks) ? payload.blocks.map(optimizeBlock) : [],
    news: Array.isArray(payload.news)
      ? payload.news.map((item) => ({
          ...item,
          imageUrl: optimizeCloudinaryImageUrl(item.imageUrl, 1200),
        }))
      : [],
    activities: Array.isArray(payload.activities)
      ? payload.activities.map((item) => ({
          ...item,
          imageUrl: optimizeCloudinaryImageUrl(item.imageUrl, 1200),
        }))
      : [],
    clubs: Array.isArray(payload.clubs)
      ? payload.clubs.map((item) => ({
          ...item,
          imageUrl: optimizeCloudinaryImageUrl(item.imageUrl, 1000),
        }))
      : [],
    leaders: Array.isArray(payload.leaders)
      ? payload.leaders.map((item) => ({
          ...item,
          photoUrl: optimizeCloudinaryImageUrl(item.photoUrl, 1000),
        }))
      : [],
    opportunities: Array.isArray(payload.opportunities) ? payload.opportunities : [],
  };
}

export function clearUnionContentCache(): void {
  if (typeof window === 'undefined') return;
  try {
    window.sessionStorage.removeItem(UNION_CONTENT_CACHE_KEY);
  } catch {
    // Ignore storage access restrictions
  }
}

function readCachedUnionContent(): UnionContentState | null {
  if (typeof window === 'undefined' || process.env.NODE_ENV === 'test') return null;
  try {
    const raw = window.sessionStorage.getItem(UNION_CONTENT_CACHE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as { savedAt?: number; data?: Partial<UnionContentState> };
    if (
      !parsed ||
      typeof parsed.savedAt !== 'number' ||
      Date.now() - parsed.savedAt > UNION_CONTENT_CACHE_TTL_MS
    ) {
      return null;
    }
    const normalized = normalizeUnionContentState(parsed.data);
    return normalized.hasLiveData ? normalized : null;
  } catch {
    return null;
  }
}

function writeCachedUnionContent(data: UnionContentState): void {
  if (typeof window === 'undefined' || process.env.NODE_ENV === 'test' || !data.hasLiveData) return;
  try {
    window.sessionStorage.setItem(
      UNION_CONTENT_CACHE_KEY,
      JSON.stringify({ savedAt: Date.now(), data })
    );
  } catch {
    // Ignore storage quota errors
  }
}

const UnionContentContext = createContext<UnionContentState>(DEFAULT_STATE);

export function UnionContentProvider({
  children,
  initialData,
}: {
  children: React.ReactNode;
  initialData?: UnionContentState;
}) {
  const parentContext = useContext(UnionContentContext);
  const hasParentLiveData = parentContext.hasLiveData && !initialData?.hasLiveData;
  const normalizedInitial = useMemo(
    () => (initialData?.hasLiveData ? normalizeUnionContentState(initialData) : DEFAULT_STATE),
    [initialData]
  );

  const [state, setState] = useState<UnionContentState>(normalizedInitial);
  const initialLiveRef = useRef(normalizedInitial.hasLiveData);

  useEffect(() => {
    if (normalizedInitial.hasLiveData) {
      initialLiveRef.current = true;
      setState(normalizedInitial);
      writeCachedUnionContent(normalizedInitial);
    }
  }, [normalizedInitial]);

  useEffect(() => {
    if (hasParentLiveData || initialLiveRef.current) return;
    if (typeof window === 'undefined' || typeof fetch !== 'function') return;

    const cached = readCachedUnionContent();
    if (cached) {
      setState(cached);
    }

    const controller = new AbortController();

    fetch('/api/public/union-content', { signal: controller.signal, cache: 'no-store' })
      .then((res) => (res.ok ? res.json() : null))
      .then((payload: Partial<UnionContentState> | null) => {
        if (controller.signal.aborted) return;
        const normalized = normalizeUnionContentState(payload);
        if (!normalized.hasLiveData) return;
        setState(normalized);
        writeCachedUnionContent(normalized);
      })
      .catch(() => {
        // Fallback to static editorial defaults cleanly
      });

    return () => controller.abort();
  }, [hasParentLiveData]);

  if (hasParentLiveData) {
    return <>{children}</>;
  }

  return (
    <UnionContentContext.Provider value={state}>{children}</UnionContentContext.Provider>
  );
}

export function useUnionContent(): UnionContentState {
  return useContext(UnionContentContext);
}

export interface BlockFallback {
  eyebrow?: string;
  headline?: string;
  subheadline?: string;
  body?: string;
  ctaLabel?: string;
  ctaHref?: string;
  secondaryCtaLabel?: string;
  secondaryCtaHref?: string;
  imageUrl?: string;
  imageAlt?: string;
  meta?: LiveBlockMeta;
}

function mergeBlockMeta(
  fallbackMeta?: LiveBlockMeta,
  liveMeta?: Record<string, unknown> | null
): LiveBlockMeta | undefined {
  if (!fallbackMeta && !liveMeta) return undefined;
  const raw = (liveMeta ?? {}) as Partial<LiveBlockMeta>;
  const resolvedItems =
    Array.isArray(raw.items) && raw.items.length > 0
      ? raw.items.filter(
          (item): item is LiveBlockMetaItem =>
            Boolean(item && typeof item === 'object' && typeof item.title === 'string')
        )
      : fallbackMeta?.items;

  return {
    ...(fallbackMeta ?? {}),
    ...(typeof raw.caption === 'string' && raw.caption ? { caption: raw.caption } : {}),
    ...(typeof raw.missionText === 'string' && raw.missionText ? { missionText: raw.missionText } : {}),
    ...(typeof raw.visionText === 'string' && raw.visionText ? { visionText: raw.visionText } : {}),
    ...(typeof raw.secondaryBody === 'string' && raw.secondaryBody
      ? { secondaryBody: raw.secondaryBody }
      : {}),
    ...(typeof raw.secondaryImageUrl === 'string' && raw.secondaryImageUrl
      ? { secondaryImageUrl: raw.secondaryImageUrl }
      : {}),
    ...(typeof raw.secondaryImageAlt === 'string' && raw.secondaryImageAlt
      ? { secondaryImageAlt: raw.secondaryImageAlt }
      : {}),
    ...(typeof raw.secondaryImageCaption === 'string' && raw.secondaryImageCaption
      ? { secondaryImageCaption: raw.secondaryImageCaption }
      : {}),
    ...(typeof raw.primaryImageCaption === 'string' && raw.primaryImageCaption
      ? { primaryImageCaption: raw.primaryImageCaption }
      : {}),
    ...(typeof raw.calloutTitle === 'string' && raw.calloutTitle
      ? { calloutTitle: raw.calloutTitle }
      : {}),
    ...(typeof raw.calloutDescription === 'string' && raw.calloutDescription
      ? { calloutDescription: raw.calloutDescription }
      : {}),
    ...(typeof raw.tag === 'string' && raw.tag ? { tag: raw.tag } : {}),
    ...(typeof raw.subtitle === 'string' && raw.subtitle ? { subtitle: raw.subtitle } : {}),
    ...(typeof raw.bannerEnabled === 'boolean' ? { bannerEnabled: raw.bannerEnabled } : {}),
    ...(typeof raw.bannerText === 'string' && raw.bannerText ? { bannerText: raw.bannerText } : {}),
    ...(typeof raw.bannerHref === 'string' && raw.bannerHref ? { bannerHref: raw.bannerHref } : {}),
    ...(typeof raw.videoUrl === 'string' && raw.videoUrl ? { videoUrl: raw.videoUrl } : {}),
    ...(typeof raw.videoPublicId === 'string' && raw.videoPublicId
      ? { videoPublicId: raw.videoPublicId }
      : {}),
    ...(resolvedItems ? { items: resolvedItems } : {}),
  };
}

export function useUnionBlock<T extends BlockFallback>(
  pageKey: string,
  sectionKey: string,
  fallback: T
): T {
  const { blocks } = useUnionContent();
  return useMemo(() => {
    const match = blocks.find(
      (b) => b.pageKey === pageKey && b.sectionKey === sectionKey
    );
    if (!match) return fallback;
    return {
      ...fallback,
      eyebrow: match.eyebrow || fallback.eyebrow,
      headline: match.headline || fallback.headline,
      subheadline: match.subheadline || fallback.subheadline,
      body: match.body || fallback.body,
      ctaLabel: match.ctaLabel || fallback.ctaLabel,
      ctaHref: match.ctaHref || fallback.ctaHref,
      secondaryCtaLabel: match.secondaryCtaLabel || fallback.secondaryCtaLabel,
      secondaryCtaHref: match.secondaryCtaHref || fallback.secondaryCtaHref,
      imageUrl: match.imageUrl || fallback.imageUrl,
      imageAlt: match.imageAlt || fallback.imageAlt,
      meta: mergeBlockMeta(fallback.meta, match.metaJson),
    };
  }, [blocks, pageKey, sectionKey, fallback]);
}

export function mergeNewsWithCms(
  defaults: readonly NewsArticleItem[],
  live: readonly LiveNewsRecord[]
): NewsArticleItem[] {
  if (!live || live.length === 0) return [...defaults];
  const mapped: NewsArticleItem[] = live.map((item) => ({
    slug: item.slug,
    title: item.title,
    summary: item.summary,
    category: (item.category as NewsCategory) || 'Union Update',
    dateLabel: item.dateLabel,
    isoDate: item.publishedAt.slice(0, 10),
    readTime: item.readTime || '3 min read',
    authorUnit: item.authorUnit || 'AMU Student Union',
    featured: item.featured,
    image: item.imageUrl,
    imageAlt: item.imageAlt,
    takeaways: item.takeaways.length > 0 ? item.takeaways : [item.summary],
    body: item.bodyParagraphs.length > 0 ? item.bodyParagraphs : [item.summary],
  }));
  const seen = new Set(mapped.map((m) => m.slug));
  return [...mapped, ...defaults.filter((d) => !seen.has(d.slug))];
}

const MONTH_NAME_TO_NUM: Record<string, number> = {
  jan: 1,
  january: 1,
  feb: 2,
  february: 2,
  mar: 3,
  march: 3,
  apr: 4,
  april: 4,
  may: 5,
  jun: 6,
  june: 6,
  jul: 7,
  july: 7,
  aug: 8,
  august: 8,
  sep: 9,
  sept: 9,
  september: 9,
  oct: 10,
  october: 10,
  nov: 11,
  november: 11,
  dec: 12,
  december: 12,
};

function resolveActivityCalendarDay(
  item: LiveActivityRecord,
  fallback?: CampusActivityItem['calendarDay'],
): CampusActivityItem['calendarDay'] {
  if (
    item.calendarMonthKey &&
    typeof item.calendarDay === 'number' &&
    item.calendarDay >= 1 &&
    item.calendarDay <= 31
  ) {
    return {
      monthKey: item.calendarMonthKey as CalendarMonthKey,
      day: item.calendarDay,
    };
  }

  const match = item.dateLabel.trim().match(/^([A-Za-z]+)\s+(\d{1,2})(?:,?\s*(\d{4}))?/);
  if (match) {
    const monthNum = MONTH_NAME_TO_NUM[match[1].toLowerCase()];
    const day = Number(match[2]);
    const year = match[3] ? Number(match[3]) : 2026;
    if (monthNum && day >= 1 && day <= 31) {
      return {
        monthKey: `${year}-${String(monthNum).padStart(2, '0')}` as CalendarMonthKey,
        day,
      };
    }
  }

  return fallback;
}

export function mergeActivitiesWithCms(
  defaults: readonly CampusActivityItem[],
  live: readonly LiveActivityRecord[]
): CampusActivityItem[] {
  if (!live || live.length === 0) return [...defaults];
  const defaultBySlug = new Map(defaults.map((d) => [d.slug, d]));
  const mapped: CampusActivityItem[] = live.map((item) => {
    const fallbackItem = defaultBySlug.get(item.slug);
    return {
      slug: item.slug,
      title: item.title,
      shortTitle: item.shortTitle,
      summary: item.summary,
      overviewParagraph: item.overviewParagraph,
      category: (item.category as ActivityCategory) || 'Cultural Events',
      status: (item.statusLabel as ActivityStatus) || 'Registration Open',
      timeframe: item.timeframe === 'past' ? 'past' : 'upcoming',
      dateRangeBucket:
        item.dateRangeBucket === 'this-week' || item.dateRangeBucket === 'next-month'
          ? item.dateRangeBucket
          : 'this-month',
      dateLabel: item.dateLabel,
      timeLabel: item.timeLabel,
      venue: item.venue,
      campusLocation: item.campusLocation,
      organizer: item.organizer,
      contactEmail: item.contactEmail,
      participationModel: item.participationModel,
      objectives: item.objectives,
      requirements: item.requirements,
      speakers: item.speakers,
      image: item.imageUrl,
      imageAlt: item.imageAlt,
      featured: item.featured,
      displayMode: item.displayMode === 'compact' ? 'compact' : 'row',
      calendarDay: resolveActivityCalendarDay(item, fallbackItem?.calendarDay),
      schedule: fallbackItem?.schedule ?? [],
    };
  });
  const seen = new Set(mapped.map((m) => m.slug));
  return [...mapped, ...defaults.filter((d) => !seen.has(d.slug))];
}

const STUDIO_CATEGORY_ALIAS: Record<string, string> = {
  academic: 'Academic Clubs',
  'academic clubs': 'Academic Clubs',
  technology: 'Technology Clubs',
  'technology clubs': 'Technology Clubs',
  'arts & culture': 'Arts and Creative Clubs',
  'arts and creative': 'Arts and Creative Clubs',
  'arts and creative clubs': 'Arts and Creative Clubs',
  cultural: 'Cultural Organizations',
  'cultural organizations': 'Cultural Organizations',
  sports: 'Sports Clubs',
  'sports clubs': 'Sports Clubs',
  volunteering: 'Social and Volunteer Organizations',
  community: 'Social and Volunteer Organizations',
  'social and volunteer organizations': 'Social and Volunteer Organizations',
  professional: 'Professional Societies',
  'professional societies': 'Professional Societies',
};

function inferClubDepartment(deptText: string): StudentOrgProfile['dept'] {
  const lower = deptText.toLowerCase();
  if (
    lower.includes('technology') ||
    lower.includes('engineering') ||
    lower.includes('computing') ||
    lower.includes('software') ||
    lower.includes('architecture')
  ) {
    return 'technology';
  }
  if (
    lower.includes('natural') ||
    lower.includes('science') ||
    lower.includes('computational') ||
    lower.includes('biology') ||
    lower.includes('chemistry') ||
    lower.includes('physics')
  ) {
    return 'natural';
  }
  if (
    lower.includes('social') ||
    lower.includes('law') ||
    lower.includes('humanities') ||
    lower.includes('business') ||
    lower.includes('economics')
  ) {
    return 'social';
  }
  return 'cross';
}

export function mergeClubsWithCms(
  defaults: readonly StudentOrgProfile[],
  live: readonly LiveClubRecord[]
): StudentOrgProfile[] {
  if (!live || live.length === 0) return [...defaults];
  const validCategories = new Set<string>(CLUB_DIRECTORY_CATEGORIES.map((c) => c.value));
  const mapped: StudentOrgProfile[] = live.map((club) => {
    const rawCat = club.category.trim();
    const aliasMatch = STUDIO_CATEGORY_ALIAS[rawCat.toLowerCase()];
    const resolvedCategory = validCategories.has(rawCat)
      ? rawCat
      : aliasMatch ?? 'Academic Clubs';
    const lowerStatus = club.statusLabel.toLowerCase();
    const isSelective =
      lowerStatus.includes('selective') ||
      lowerStatus.includes('application') ||
      lowerStatus.includes('tryout');

    return {
      id: club.id,
      slug: club.slug,
      name: club.name,
      logo: club.name
        .split(' ')
        .filter(Boolean)
        .slice(0, 2)
        .map((w) => w[0]?.toUpperCase() ?? '')
        .join(''),
      cover: club.imageUrl,
      category: resolvedCategory as StudentOrgProfile['category'],
      dept: inferClubDepartment(club.department),
      deptLabel: club.department,
      status: isSelective ? 'selective' : 'open',
      statusLabel: club.statusLabel,
      registrationOpen: club.registrationOpen ?? true,
      subLabel: `${resolvedCategory} · ${club.department}`,
      meetingSchedule: club.meetingSchedule,
      memberLabel: `${club.memberCount || 30}+ active members`,
      description: club.description,
      about: club.description,
      contact: club.leadContact,
      requirements: club.meetingSchedule
        ? `Open to currently enrolled AMU students. Meets ${club.meetingSchedule}.`
        : 'Open to currently enrolled Arba Minch University students.',
      featured: club.featured,
    };
  });
  const seen = new Set(mapped.map((m) => m.name.toLowerCase()));
  return [...mapped, ...defaults.filter((d) => !seen.has(d.name.toLowerCase()))];
}

export function mergeOpportunitiesWithCms(
  defaults: readonly StudentOpportunityItem[],
  live: readonly LiveOpportunityRecord[]
): StudentOpportunityItem[] {
  if (!live || live.length === 0) return [...defaults];
  const mapped: StudentOpportunityItem[] = live.map((item) => ({
    id: item.slug || item.id,
    title: item.title,
    category: (item.category as OpportunityCategory) || 'Scholarships',
    eligibility: (item.eligibility as EligibilityLevel) || 'All Students',
    sponsor: item.sponsor,
    fundingOrStipend: item.fundingOrStipend,
    deadlineLabel: item.deadlineLabel,
    statusLabel:
      item.statusLabel === 'Closing Soon' || item.statusLabel === 'Upcoming Cycle'
        ? item.statusLabel
        : 'Open for Applications',
    summary: item.summary,
    checklist: item.checklist.length > 0 ? item.checklist : [item.endorsementNote],
    endorsementNote: item.endorsementNote,
  }));
  const seen = new Set(mapped.map((m) => m.title.toLowerCase()));
  return [...mapped, ...defaults.filter((d) => !seen.has(d.title.toLowerCase()))];
}
