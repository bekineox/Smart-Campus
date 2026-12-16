import { z } from 'zod';

const optionalTrimmed = (max: number) => z.string().trim().max(max).nullable().optional();

const urlOrLocalPath = z
  .string()
  .trim()
  .min(1, 'Image URL is required')
  .max(600)
  .refine(
    (val) => val.startsWith('/images/') || val.startsWith('https://'),
    'Image must be a local /images/ path or HTTPS URL',
  );

export const PageBlockUpsertSchema = z.object({
  pageKey: z.string().trim().min(2).max(60),
  sectionKey: z.string().trim().min(2).max(60),
  eyebrow: optionalTrimmed(120),
  headline: optionalTrimmed(240),
  subheadline: optionalTrimmed(400),
  body: optionalTrimmed(4000),
  ctaLabel: optionalTrimmed(80),
  ctaHref: optionalTrimmed(240),
  secondaryCtaLabel: optionalTrimmed(80),
  secondaryCtaHref: optionalTrimmed(240),
  imageUrl: urlOrLocalPath.nullable().optional(),
  imagePublicId: optionalTrimmed(300),
  imageAlt: optionalTrimmed(240),
  metaJson: z.record(z.string(), z.unknown()).nullable().optional(),
});

export type PageBlockUpsertDto = z.infer<typeof PageBlockUpsertSchema>;

export const NewsPostUpsertSchema = z.object({
  id: z.string().uuid().optional(),
  slug: z.string().trim().min(2).max(120).optional(),
  title: z.string().trim().min(4, 'Headline must be at least 4 characters').max(180),
  summary: z.string().trim().min(10, 'Summary is required').max(600),
  category: z.string().trim().min(2).max(60),
  dateLabel: z.string().trim().min(3).max(40),
  readTime: z.string().trim().min(2).max(30).default('3 min read'),
  authorUnit: z.string().trim().min(2).max(120).default('AMU Student Union'),
  imageUrl: urlOrLocalPath,
  imagePublicId: optionalTrimmed(300),
  imageAlt: z.string().trim().min(3).max(240),
  featured: z.boolean().default(false),
  published: z.boolean().default(true),
  takeaways: z.array(z.string().trim().min(2).max(300)).max(10).default([]),
  bodyParagraphs: z.array(z.string().trim().min(5).max(3000)).max(20).default([]),
});

export const ActivityScheduleSlotSchema = z.object({
  time: z.string().trim().min(1).max(40),
  title: z.string().trim().min(2).max(140),
  description: z.string().trim().min(2).max(400),
});

export const ActivityUpsertSchema = z.object({
  id: z.string().uuid().optional(),
  slug: z.string().trim().min(2).max(120).optional(),
  title: z.string().trim().min(4).max(180),
  shortTitle: z.string().trim().min(2).max(60),
  summary: z.string().trim().min(10).max(600),
  overviewParagraph: z.string().trim().min(10).max(3000),
  category: z.string().trim().min(2).max(60),
  statusLabel: z.string().trim().min(2).max(40).default('Registration Open'),
  timeframe: z.enum(['upcoming', 'past']).default('upcoming'),
  dateRangeBucket: z.enum(['this-week', 'this-month', 'next-month']).default('this-month'),
  dateLabel: z.string().trim().min(3).max(40),
  timeLabel: z.string().trim().min(3).max(60),
  venue: z.string().trim().min(2).max(140),
  campusLocation: z.string().trim().min(4).max(300),
  organizer: z.string().trim().min(2).max(140).default('AMU Student Union Activities Office'),
  contactEmail: z.string().trim().email().max(120).default('union@amu.edu.et'),
  participationModel: z.string().trim().min(4).max(240),
  objectives: z.string().trim().min(4).max(400),
  requirements: z.string().trim().min(4).max(400),
  speakers: z.string().trim().min(2).max(300),
  imageUrl: urlOrLocalPath,
  imagePublicId: optionalTrimmed(300),
  imageAlt: z.string().trim().min(3).max(240),
  featured: z.boolean().default(false),
  displayMode: z.enum(['row', 'compact']).default('row'),
  calendarMonthKey: z.string().trim().max(20).nullable().optional(),
  calendarDay: z.number().int().min(1).max(31).nullable().optional(),
  scheduleJson: z.array(ActivityScheduleSlotSchema).max(20).nullable().optional(),
  published: z.boolean().default(true),
});

export const ClubUpsertSchema = z.object({
  id: z.string().uuid().optional(),
  slug: z.string().trim().min(2).max(120).optional(),
  name: z.string().trim().min(3).max(140),
  category: z.string().trim().min(2).max(60),
  department: z.string().trim().min(2).max(120),
  statusLabel: z.string().trim().min(2).max(40).default('Open for Membership'),
  meetingSchedule: z.string().trim().min(2).max(140),
  memberCount: z.number().int().min(0).max(5000).default(0),
  description: z.string().trim().min(10).max(1500),
  leadContact: z.string().trim().min(3).max(140),
  presidentName: optionalTrimmed(120),
  presidentPhotoUrl: urlOrLocalPath.nullable().optional(),
  presidentPhotoPublicId: optionalTrimmed(300),
  imageUrl: urlOrLocalPath,
  imagePublicId: optionalTrimmed(300),
  imageAlt: z.string().trim().min(3).max(240),
  featured: z.boolean().default(false),
  published: z.boolean().default(true),
  registrationOpen: z.boolean().default(true),
});

export const LeaderUpsertSchema = z.object({
  id: z.string().uuid().optional(),
  name: z.string().trim().min(2).max(120),
  roleTitle: z.string().trim().min(2).max(120),
  campus: z.string().trim().min(2).max(80),
  bio: z.string().trim().min(10).max(1200),
  photoUrl: urlOrLocalPath,
  photoPublicId: optionalTrimmed(300),
  displayOrder: z.number().int().min(0).max(200).default(0),
  isActive: z.boolean().default(true),
});

export const OpportunityUpsertSchema = z.object({
  id: z.string().uuid().optional(),
  slug: z.string().trim().min(2).max(120).optional(),
  title: z.string().trim().min(4).max(180),
  category: z.string().trim().min(2).max(60),
  eligibility: z.string().trim().min(2).max(60),
  sponsor: z.string().trim().min(2).max(160),
  fundingOrStipend: z.string().trim().min(2).max(180),
  deadlineLabel: z.string().trim().min(2).max(60),
  statusLabel: z.string().trim().min(2).max(60).default('Open for Applications'),
  summary: z.string().trim().min(10).max(1200),
  checklist: z.array(z.string().trim().min(2).max(300)).max(15).default([]),
  endorsementNote: z.string().trim().min(4).max(400),
  published: z.boolean().default(true),
});

export const PublicActivityRegistrationSchema = z.object({
  kind: z.literal('activity-registration'),
  activitySlugOrId: z.string().trim().min(1).max(140),
  studentName: z.string().trim().min(2, 'Full name is required').max(120),
  studentIdCode: z.string().trim().min(3, 'AMU Student ID is required').max(60),
  campus: z.string().trim().min(2).max(80),
  email: z.string().trim().email().max(160).optional(),
});

export const PublicClubProposalSchema = z.object({
  kind: z.literal('club-proposal'),
  clubName: z.string().trim().min(3, 'Organization name is required').max(140),
  category: z.string().trim().min(2).max(60),
  proposerName: z.string().trim().min(2).max(120),
  proposerEmail: z.string().trim().email('Valid email required').max(160),
  studentIdCode: z.string().trim().min(3).max(60),
  missionSummary: z.string().trim().min(10, 'Please summarize your mission').max(1500),
});

export const PublicClubRegistrationSchema = z.object({
  kind: z.literal('club-registration'),
  clubIdOrSlug: z.string().trim().min(1).max(140),
  clubName: z.string().trim().min(2, 'Club name is required').max(140),
  studentName: z.string().trim().min(2, 'Full name is required').max(120),
  studentIdCode: z.string().trim().min(3, 'AMU Student ID is required').max(60),
  department: z.string().trim().min(2, 'Department or campus is required').max(120),
  yearLevel: z.string().trim().min(1).max(40).default('1st Year'),
  phone: optionalTrimmed(40),
  email: z.string().trim().email('Valid email required').max(160).optional().or(z.literal('')),
  interestNote: optionalTrimmed(500),
});

export const PublicEndorsementRequestSchema = z.object({
  kind: z.literal('endorsement-request'),
  opportunitySlugOrId: z.string().trim().min(1).max(140),
  studentName: z.string().trim().min(2, 'Full name is required').max(120),
  studentIdCode: z.string().trim().min(3, 'AMU Student ID is required').max(60),
  campus: z.string().trim().max(80).optional(),
  notes: z.string().trim().max(600).optional(),
});

export const PublicUnionIntakeSchema = z.discriminatedUnion('kind', [
  PublicActivityRegistrationSchema,
  PublicClubProposalSchema,
  PublicClubRegistrationSchema,
  PublicEndorsementRequestSchema,
]);

export type PublicUnionIntakeDto = z.infer<typeof PublicUnionIntakeSchema>;

export const InboxReviewUpdateSchema = z.object({
  inboxType: z.enum([
    'club-proposal',
    'club-registration',
    'endorsement-request',
    'activity-registration',
  ]),
  id: z.string().uuid(),
  status: z.enum(['PENDING', 'APPROVED', 'REJECTED', 'COMPLETED', 'REGISTERED', 'CANCELLED']),
  reviewNotes: optionalTrimmed(600),
});

export type InboxReviewUpdateDto = z.infer<typeof InboxReviewUpdateSchema>;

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

export function buildUnionSlug(title: string, explicitSlug?: string): string {
  const raw = (explicitSlug || title)
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 96);
  if (raw.length >= 2) return raw;
  return `item-${Date.now().toString(36)}`;
}
