import { z } from 'zod';

// Enums (Mirrored from Prisma Schema)
export const RoleEnum = z.enum(['STUDENT', 'ADMIN', 'STAFF', 'UNION_PRESIDENT']);
export const StaffAvailabilityEnum = z.enum(['AVAILABLE', 'ON_SITE', 'OFF_DUTY']);
export type StaffAvailability = z.infer<typeof StaffAvailabilityEnum>;
export const PriorityEnum = z.enum(['LOW', 'MEDIUM', 'HIGH', 'CRITICAL']);
export type Priority = z.infer<typeof PriorityEnum>;
export const ImpactLevelEnum = z.enum(['LOW', 'MEDIUM', 'HIGH', 'CRITICAL']);
export const CORE_ISSUE_CATEGORIES = [
  'DORMITORY',
  'WATER',
  'ELECTRICITY',
  'CLASSROOM',
  'CAFETERIA',
  'ENVIRONMENT',
  'SECURITY',
] as const;

export type IssueCategory = string;

export const IssueCategoryEnum = z
  .string()
  .trim()
  .min(2, 'Category is required')
  .max(64, 'Category name is too long')
  .transform((val) =>
    val
      .toUpperCase()
      .replace(/[^A-Z0-9]+/g, '_')
      .replace(/^_+|_+$/g, '')
  )
  .refine((val) => val.length >= 2, 'Category is required');
export const IssueStatusEnum = z.enum([
  'REPORTED',
  'ASSIGNED',
  'IN_PROGRESS',
  'VERIFICATION',
  'RESOLVED',
  'REJECTED',
]);
export type IssueStatus = z.infer<typeof IssueStatusEnum>;

// Auth Schemas
export const PASSWORD_MIN_LENGTH = 8;
export const PASSWORD_MAX_BYTES = 72;

export const PasswordSchema = z
  .string()
  .min(PASSWORD_MIN_LENGTH, 'Password must be at least 8 characters')
  .max(128, 'Password must be at most 72 bytes')
  .refine(
    (val) => new TextEncoder().encode(val).length <= PASSWORD_MAX_BYTES,
    'Password must be at most 72 bytes',
  );

export const RegisterSchema = z
  .object({
    email: z.string().trim().email().max(160),
    password: PasswordSchema,
    name: z.string().trim().min(2).max(100),
  })
  .strict();
export type RegisterDto = z.infer<typeof RegisterSchema>;

export const LoginSchema = z
  .object({
    email: z.string().trim().email().max(160),
    password: z.string().min(1, 'Password is required').max(128),
  })
  .strict();
export type LoginDto = z.infer<typeof LoginSchema>;

export const RefreshTokenSchema = z.object({
  refreshToken: z.string().min(1, 'Refresh token is required'),
});
export type RefreshTokenDto = z.infer<typeof RefreshTokenSchema>;

export const LogoutSchema = z.object({
  refreshToken: z.string().min(1, 'Refresh token is required'),
});
export type LogoutDto = z.infer<typeof LogoutSchema>;

export const ForgotPasswordSchema = z
  .object({
    email: z.string().trim().email('Please enter a valid email address').max(160),
  })
  .strict();
export type ForgotPasswordDto = z.infer<typeof ForgotPasswordSchema>;

export const ResetPasswordSchema = z
  .object({
    token: z.string().trim().min(1, 'Reset token is required').max(2048),
    newPassword: PasswordSchema,
  })
  .strict();
export type ResetPasswordDto = z.infer<typeof ResetPasswordSchema>;

export const ChangePasswordSchema = z
  .object({
    currentPassword: z.string().max(128).optional(),
    newPassword: PasswordSchema,
  })
  .strict();
export type ChangePasswordDto = z.infer<typeof ChangePasswordSchema>;

// Issue Schemas
const OptionalCoordinate = z.preprocess(
  (value) => {
    if (value === '' || value === null || value === undefined) return undefined;
    if (typeof value === 'string') return Number(value);
    return value;
  },
  z.number().finite().optional()
);

export const CreateIssueSchema = z.object({
  title: z.string().min(5).max(100),
  description: z.string().min(10),
  category: IssueCategoryEnum,
  priority: PriorityEnum.optional().default('MEDIUM'),
  location: z.string().min(2),
  latitude: OptionalCoordinate.refine((value) => value === undefined || (value >= -90 && value <= 90), {
    message: 'Latitude must be between -90 and 90',
  }),
  longitude: OptionalCoordinate.refine((value) => value === undefined || (value >= -180 && value <= 180), {
    message: 'Longitude must be between -180 and 180',
  }),
});
export type CreateIssueDto = z.infer<typeof CreateIssueSchema>;

export const AuditingLevelEnum = z.enum(['MINIMAL', 'NORMAL', 'VERBOSE']);
export type AuditingLevel = z.infer<typeof AuditingLevelEnum>;

export const UpdateSystemConfigSchema = z.object({
  maintenanceMode: z.boolean().optional(),
  maintenanceMessage: z.string().trim().max(240).nullable().optional(),
  auditingLevel: AuditingLevelEnum.optional(),
}).refine(
  (data) =>
    data.maintenanceMode !== undefined ||
    data.maintenanceMessage !== undefined ||
    data.auditingLevel !== undefined,
  { message: 'Provide at least one system configuration setting to update.' }
);
export type UpdateSystemConfigDto = z.infer<typeof UpdateSystemConfigSchema>;

export const UpdateIssueSchema = z.object({
  title: z.string().trim().min(5, 'Title must be at least 5 characters').max(100, 'Title must be at most 100 characters').optional(),
  description: z.string().trim().min(10, 'Description must be at least 10 characters').optional(),
  category: IssueCategoryEnum.optional(),
  location: z.string().trim().min(2, 'Location must be at least 2 characters').optional(),
  status: IssueStatusEnum.optional(),
  priority: PriorityEnum.optional(),
  assignedDepartmentId: z.string().uuid().optional().nullable(),
  assignedStaffId: z.string().uuid().optional().nullable(),
  helperStaffIds: z.array(z.string().uuid()).max(10).optional(),
  internalNotes: z.string().optional().nullable(),
});
export type UpdateIssueDto = z.infer<typeof UpdateIssueSchema>;

export const StudentUpdateIssueSchema = z.object({
  title: z.string().trim().min(5, 'Title must be at least 5 characters').max(100, 'Title must be at most 100 characters').optional(),
  description: z.string().trim().min(10, 'Description must be at least 10 characters').optional(),
  category: IssueCategoryEnum.optional(),
  priority: PriorityEnum.optional(),
  location: z.string().trim().min(2, 'Location must be at least 2 characters').optional(),
});
export type StudentUpdateIssueDto = z.infer<typeof StudentUpdateIssueSchema>;

export const WithdrawIssueSchema = z.object({
  reason: z.string().trim().max(500, 'Reason must be at most 500 characters').optional(),
});
export type WithdrawIssueDto = z.infer<typeof WithdrawIssueSchema>;

export const NotificationPreferencesSchema = z.object({
  issueStatusUpdates: z.boolean().default(true),
  commentAndMentionAlerts: z.boolean().default(true),
  buildingWatchAlerts: z.boolean().default(true),
  verificationReminders: z.boolean().default(true),
  emailDigestAlerts: z.boolean().default(false),
});
export type NotificationPreferences = z.infer<typeof NotificationPreferencesSchema>;

export const DEFAULT_NOTIFICATION_PREFERENCES: NotificationPreferences = {
  issueStatusUpdates: true,
  commentAndMentionAlerts: true,
  buildingWatchAlerts: true,
  verificationReminders: true,
  emailDigestAlerts: false,
};

export const MarkAffectedSchema = z.object({
  building: z.string().min(1).max(100).optional(),
  floor: z.string().min(1).max(50).optional(),
});
export type MarkAffectedDto = z.infer<typeof MarkAffectedSchema>;

export const IssueSortByEnum = z.enum(['impactLevel', 'affectedStudentsCount', 'supportVotesCount', 'createdAt']);
export const SortOrderEnum = z.enum(['asc', 'desc']);

export type ImpactLevel = z.infer<typeof ImpactLevelEnum>;

export type IssueImpactSummary = {
  affectedStudentsCount: number;
  supportVotesCount: number;
  impactLevel: ImpactLevel;
  isAffected?: boolean;
};

export type AffectedBreakdownItem = {
  building: string;
  floor: string | null;
  count: number;
  label: string;
};

export function calculateImpactLevelFromCount(count: number): ImpactLevel {
  if (count >= 151) return 'CRITICAL';
  if (count >= 51) return 'HIGH';
  if (count >= 11) return 'MEDIUM';
  return 'LOW';
}

export const IMPACT_LEVEL_RANK: Record<ImpactLevel, number> = {
  LOW: 1,
  MEDIUM: 2,
  HIGH: 3,
  CRITICAL: 4,
};

// Comment Schemas
export const CreateCommentSchema = z.object({
  content: z.string().max(2000, 'Comment is too long').default(''),
  imageUrl: z.string().nullable().optional(),
  isInternal: z.boolean().optional(),
}).superRefine((data, ctx) => {
  if (!data.content.trim() && !data.imageUrl) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      message: 'A comment must have text or an image',
      path: ['content'],
    });
  }
});
export type CreateCommentDto = z.infer<typeof CreateCommentSchema>;

export const UpdateCommentSchema = z.object({
  content: z.string().max(2000, 'Comment is too long').optional(),
  imageUrl: z.string().nullable().optional(),
}).superRefine((data, ctx) => {
  if (data.content === undefined && data.imageUrl === undefined) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      message: 'Provide updated comment text or attachment',
      path: ['content'],
    });
  }
});
export type UpdateCommentDto = z.infer<typeof UpdateCommentSchema>;

// Preventive Maintenance Schemas
export const PreventiveStatusEnum = z.enum(['ACTIVE', 'PAUSED', 'DISMISSED']);
export type PreventiveStatus = z.infer<typeof PreventiveStatusEnum>;

export const CreatePreventiveScheduleSchema = z.object({
  fingerprintKey: z.string().min(3).max(200).optional(),
  title: z.string().min(4).max(120),
  description: z.string().min(10).max(2000),
  category: IssueCategoryEnum,
  priority: PriorityEnum.optional().default('MEDIUM'),
  location: z.string().min(2).max(160),
  latitude: OptionalCoordinate.refine((value) => value === undefined || (value >= -90 && value <= 90), {
    message: 'Latitude must be between -90 and 90',
  }),
  longitude: OptionalCoordinate.refine((value) => value === undefined || (value >= -180 && value <= 180), {
    message: 'Longitude must be between -180 and 180',
  }),
  departmentId: z.string().uuid().optional().nullable(),
  assignedStaffId: z.string().uuid().optional().nullable(),
  intervalDays: z.number().int().min(1).max(365).optional().default(30),
  sourceIssueCount: z.number().int().min(0).max(10000).optional().default(0),
  status: PreventiveStatusEnum.optional().default('ACTIVE'),
  createWorkOrderNow: z.boolean().optional().default(false),
});
export type CreatePreventiveScheduleDto = z.infer<typeof CreatePreventiveScheduleSchema>;

export const UpdatePreventiveScheduleSchema = z.object({
  title: z.string().trim().min(4).max(120).optional(),
  description: z.string().trim().min(10).max(2000).optional(),
  category: IssueCategoryEnum.optional(),
  location: z.string().trim().min(2).max(160).optional(),
  priority: PriorityEnum.optional(),
  departmentId: z.string().uuid().optional().nullable(),
  assignedStaffId: z.string().uuid().optional().nullable(),
  intervalDays: z.number().int().min(1).max(365).optional(),
  status: PreventiveStatusEnum.optional(),
  nextDueAt: z.string().datetime().optional(),
});
export type UpdatePreventiveScheduleDto = z.infer<typeof UpdatePreventiveScheduleSchema>;

// Category Auto-Routing & SLA Escalation Schemas
export const UpsertRoutingRuleSchema = z.object({
  category: IssueCategoryEnum,
  departmentId: z.string().uuid().nullable(),
  autoAssign: z.boolean().default(true),
});
export type UpsertRoutingRuleDto = z.infer<typeof UpsertRoutingRuleSchema>;

export const EscalateIssueSchema = z.object({
  bumpPriority: z.boolean().optional().default(true),
  note: z.string().trim().max(400).optional(),
});
export type EscalateIssueDto = z.infer<typeof EscalateIssueSchema>;

export const StaffSpecialtySchema = z.string().trim().max(80).nullable().optional();

export function normalizeStaffSpecialty(raw: string | null | undefined): string | null | undefined {
  if (raw === undefined) return undefined;
  return raw?.trim() || null;
}

export const AdminCreateUserSchema = z.object({
  name: z.string().trim().min(2, 'Full name is required').max(100),
  email: z.string().trim().email('Valid email is required').max(160),
  password: PasswordSchema,
  role: RoleEnum.default('STAFF'),
  departmentId: z.string().uuid().nullable().optional(),
  isManager: z.boolean().optional().default(false),
  specialty: StaffSpecialtySchema,
});
export type AdminCreateUserDto = z.infer<typeof AdminCreateUserSchema>;

export const AdminBulkTriageSchema = z
  .object({
    issueIds: z.array(z.string().uuid()).min(1, 'Select at least one issue').max(100),
    assignedDepartmentId: z.string().uuid().nullable().optional(),
    priority: PriorityEnum.optional(),
    status: IssueStatusEnum.optional(),
  })
  .refine(
    (data) =>
      data.assignedDepartmentId !== undefined ||
      data.priority !== undefined ||
      data.status !== undefined,
    { message: 'Provide a department, priority, or status update' }
  );
export type AdminBulkTriageDto = z.infer<typeof AdminBulkTriageSchema>;

export const AdvisoryAudienceEnum = z.enum(['ALL', 'STUDENTS', 'STAFF', 'MANAGERS', 'DEPARTMENT']);
export type AdvisoryAudience = z.infer<typeof AdvisoryAudienceEnum>;

export const AdvisorySeverityEnum = z.enum(['INFO', 'MAINTENANCE', 'EMERGENCY']);
export type AdvisorySeverity = z.infer<typeof AdvisorySeverityEnum>;

export const CreateCampusAdvisorySchema = z
  .object({
    title: z.string().trim().min(3, 'Title is required').max(120).optional(),
    message: z.string().trim().min(5, 'Announcement message is too short').max(500),
    audience: AdvisoryAudienceEnum.default('ALL'),
    severity: AdvisorySeverityEnum.default('INFO'),
    departmentId: z.string().uuid().nullable().optional(),
    pinBanner: z.boolean().default(false),
    expiresAt: z.string().datetime().nullable().optional(),
  })
  .superRefine((data, ctx) => {
    if (data.audience === 'DEPARTMENT' && !data.departmentId) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['departmentId'],
        message: 'Select a target department when targeting a specific department.',
      });
    }
    if (data.pinBanner && data.expiresAt) {
      const exp = new Date(data.expiresAt);
      if (Number.isNaN(exp.getTime()) || exp.getTime() <= Date.now()) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['expiresAt'],
          message: 'Banner expiry time must be in the future.',
        });
      }
    }
  });
export type CreateCampusAdvisoryDto = z.infer<typeof CreateCampusAdvisorySchema>;

export const UpdateCampusAdvisorySchema = z.object({
  isActive: z.boolean().optional(),
  pinBanner: z.boolean().optional(),
  expiresAt: z.string().datetime().nullable().optional(),
});
export type UpdateCampusAdvisoryDto = z.infer<typeof UpdateCampusAdvisorySchema>;

export const UpdateSlaPolicySchema = z
  .object({
    criticalHours: z.coerce.number().int().min(1).max(168),
    highHours: z.coerce.number().int().min(1).max(336),
    mediumHours: z.coerce.number().int().min(1).max(720),
    lowHours: z.coerce.number().int().min(1).max(1440),
    verificationReminderHours: z.coerce.number().int().min(0).max(720),
    autoCloseVerificationHours: z.coerce.number().int().min(0).max(1440),
    autoBumpPriorityOnSweep: z.boolean().default(true),
  })
  .superRefine((data, ctx) => {
    if (data.criticalHours > data.highHours) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['highHours'],
        message: 'SLA targets must be non-decreasing: Critical hours cannot exceed High hours.',
      });
    }
    if (data.highHours > data.mediumHours) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['mediumHours'],
        message: 'SLA targets must be non-decreasing: High hours cannot exceed Medium hours.',
      });
    }
    if (data.mediumHours > data.lowHours) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['lowHours'],
        message: 'SLA targets must be non-decreasing: Medium hours cannot exceed Low hours.',
      });
    }
    if (
      data.verificationReminderHours > 0 &&
      data.autoCloseVerificationHours > 0 &&
      data.verificationReminderHours >= data.autoCloseVerificationHours
    ) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['verificationReminderHours'],
        message:
          'Verification reminder window must be shorter than the auto-close verification window.',
      });
    }
  });
export type UpdateSlaPolicyDto = z.infer<typeof UpdateSlaPolicySchema>;

// Work Blockers & Shift Handoff Schemas
export const WorkBlockerReasonEnum = z.enum([
  'WAITING_PARTS',
  'EXTERNAL_VENDOR',
  'ACCESS_LOCKED',
  'SAFETY_ISOLATION',
]);
export type WorkBlockerReason = z.infer<typeof WorkBlockerReasonEnum>;

export type IssueBlockerInfo = {
  reason: WorkBlockerReason;
  label: string;
  etaNote: string | null;
  setAt: string;
  setById?: string | null;
  setByName?: string | null;
};

export const SetIssueBlockerSchema = z.object({
  reason: WorkBlockerReasonEnum.nullable(),
  etaNote: z
    .string()
    .trim()
    .max(240, 'ETA note must be 240 characters or fewer')
    .optional()
    .nullable(),
});
export type SetIssueBlockerDto = z.infer<typeof SetIssueBlockerSchema>;

export const ShiftHandoffActionEnum = z.enum(['RELEASE', 'TRANSFER', 'KEEP']);
export type ShiftHandoffAction = z.infer<typeof ShiftHandoffActionEnum>;

export const ShiftHandoffSchema = z
  .object({
    action: ShiftHandoffActionEnum,
    targetStaffId: z.string().uuid().optional().nullable(),
    handoffNote: z
      .string()
      .trim()
      .max(500, 'Handoff note must be 500 characters or fewer')
      .optional()
      .nullable(),
    issueIds: z.array(z.string().uuid()).max(100).optional(),
  })
  .superRefine((data, ctx) => {
    if (data.action === 'TRANSFER' && !data.targetStaffId) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['targetStaffId'],
        message: 'Select a teammate to transfer your open tickets to.',
      });
    }
  });
export type ShiftHandoffDto = z.infer<typeof ShiftHandoffSchema>;

// Pre-Verification Diagnostic Summary
export const DiagnosticSummarySchema = z.object({
  rootCause: z.string().trim().max(240).optional().default(''),
  actionTaken: z.string().trim().max(400).optional().default(''),
  partsUsed: z.string().trim().max(240).optional().nullable(),
  safetyTested: z.boolean().optional().default(false),
});
export type DiagnosticSummaryDto = z.infer<typeof DiagnosticSummarySchema>;

export const UpdateIssueStatusSchema = z.object({
  status: IssueStatusEnum,
  diagnosticSummary: DiagnosticSummarySchema.optional().nullable(),
  rejectionReason: z.string().trim().max(400).optional().nullable(),
});
export type UpdateIssueStatusDto = z.infer<typeof UpdateIssueStatusSchema>;

// Student Saved Campus Zones ("My Buildings")
export const MAX_SAVED_CAMPUS_ZONES = 3;
export const SavedCampusZonesSchema = z
  .array(z.string().trim().min(2, 'Building name is too short').max(80))
  .max(MAX_SAVED_CAMPUS_ZONES, `You can pin up to ${MAX_SAVED_CAMPUS_ZONES} campus buildings.`);

// Student Resolution Verification Schema
export const VerifyIssueSchema = z
  .object({
    resolved: z.boolean(),
    rating: z.coerce
      .number()
      .int('Rating must be a whole number')
      .min(1, 'Rating must be between 1 and 5')
      .max(5, 'Rating must be between 1 and 5')
      .optional()
      .nullable(),
    feedback: z
      .string()
      .trim()
      .max(500, 'Feedback must be 500 characters or fewer')
      .optional()
      .nullable(),
    reason: z
      .string()
      .trim()
      .max(500, 'Reason must be 500 characters or fewer')
      .optional()
      .nullable(),
  })
  .superRefine((data, ctx) => {
    if (!data.resolved && (!data.reason || data.reason.trim().length === 0)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['reason'],
        message: 'Please provide a reason when reopening an issue.',
      });
    }
  });
export type VerifyIssueDto = z.infer<typeof VerifyIssueSchema>;
