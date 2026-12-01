import { prisma } from '@/lib/prisma';
import { Priority, IssueStatus, Prisma } from '@prisma/client';
import { CreateIssueSchema, StudentUpdateIssueSchema, UpdateIssueSchema } from '@/shared';
import { uploadImageBuffer, deleteImagesBulk, CloudinaryUploadResult } from '@/lib/cloudinary';
import { notifyAdmins, notifyDepartmentManagers, createNotification } from '@/features/notifications/services/notification.service';
import {
  validateImageBuffer,
  validateIssueImageFiles,
} from '@/lib/upload-validation';
import {
  canUpdateIssue,
  getIssueUpdateForbiddenMessage,
} from '@/features/issues/utils/issue-permissions';
import { getClientIp } from '@/lib/auth';
import { RoutingService } from '@/features/routing/services/routing.service';
import { SystemConfigService } from '@/features/admin/services/system-config.service';

export const issueInclude = {
  author: { select: { name: true, email: true } },
  assignedDepartment: true,
  assignedStaff: {
    select: { id: true, name: true, email: true, availability: true, specialty: true },
  },
  helpers: {
    include: {
      user: {
        select: { id: true, name: true, email: true, availability: true, specialty: true },
      },
    },
  },
  _count: { select: { upvotes: true } },
  images: true,
};

/**
 * The PATCH route's response shape includes `upvotes: true` (full array),
 * which differs from the create-path `_count`. Preserve this exact shape
 * so the API response contract doesn't change.
 */
const updateIssueInclude = {
  author: { select: { name: true, email: true } },
  assignedDepartment: true,
  assignedStaff: {
    select: { id: true, name: true, email: true, availability: true, specialty: true },
  },
  helpers: {
    include: {
      user: {
        select: { id: true, name: true, email: true, availability: true, specialty: true },
      },
    },
  },
  upvotes: true,
  images: true,
};

// ── Types ──────────────────────────────────────────────────────────────────

export type ExistingIssueType = Prisma.IssueGetPayload<{
  include: { images: true; helpers: { select: { userId: true } } };
}>;

type ExistingIssueWithRelations = ExistingIssueType;

export type UpdatedIssueType = Prisma.IssueGetPayload<{
  include: typeof updateIssueInclude
}>;

type UpdateUser = {
  id: string;
  role: string;
  departmentId?: string | null;
  isManager?: boolean;
};

export class IssueServiceError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.name = 'IssueServiceError';
    this.status = status;
  }
}

export class IssueService {
  /**
   * Creates a new issue, processes any image uploads, and sends notifications.
   * Throws ZodError on validation failure, or UploadValidationError on image issues.
   */
  static async createIssue(
    payload: unknown,
    user: { id: string; role: string; departmentId?: string | null; isManager?: boolean },
    imageFiles: File[] = []
  ) {
    if (user.role !== 'STUDENT') {
      throw new IssueServiceError('Only students can report new issues.', 403);
    }

    const sysConfig = await SystemConfigService.getConfig();
    if (sysConfig.maintenanceMode) {
      throw new IssueServiceError(
        sysConfig.maintenanceMessage ||
          'Issue reporting is temporarily paused for scheduled system maintenance.',
        503
      );
    }

    const validated = CreateIssueSchema.parse(payload);

    const resolvedDeptId = await RoutingService.resolveDepartmentForCategory(
      validated.category
    );
    const assignedDepartmentId = resolvedDeptId ?? undefined;
    const initialStatus = assignedDepartmentId ? 'ASSIGNED' : 'REPORTED';

    // Validate & upload images BEFORE persisting the Issue so a storage
    // misconfiguration/error never leaves behind an imageless orphan issue.
    let uploadResults: CloudinaryUploadResult[] = [];
    if (imageFiles.length > 0) {
      const validImageFiles = validateIssueImageFiles(imageFiles);
      const uploadPromises = validImageFiles.map(async (file, index) => {
        const bytes = await file.arrayBuffer();
        const buffer = Buffer.from(bytes);
        validateImageBuffer(buffer, {
          declaredMimeType: file.type,
          fieldName: `Image ${index + 1}`,
        });
        return uploadImageBuffer(buffer, 'smart-campus/issues');
      });

      uploadResults = await Promise.all(uploadPromises);
    }

    let issueWithImages;
    try {
      issueWithImages = await prisma.issue.create({
        data: {
          title: validated.title,
          description: validated.description,
          category: validated.category,
          location: validated.location,
          latitude: validated.latitude,
          longitude: validated.longitude,
          priority: (validated.priority || 'MEDIUM') as Priority,
          authorId: user.id,
          affectedStudentsCount: 0,
          supportVotesCount: 0,
          impactLevel: 'LOW' as const,
          status: initialStatus as IssueStatus,
          assignedDepartmentId,
          ...(uploadResults.length > 0
            ? {
                images: {
                  create: uploadResults.map((result) => ({
                    secure_url: result.url,
                    public_id: result.publicId,
                  })),
                },
              }
            : {}),
        },
        include: issueInclude,
      });
    } catch (dbErr) {
      if (uploadResults.length > 0) {
        await deleteImagesBulk(uploadResults.map((r) => r.publicId));
      }
      throw dbErr;
    }

    await notifyAdmins(`A new issue "${issueWithImages.title}" has been reported.`, issueWithImages.id);

    if (assignedDepartmentId) {
      await notifyDepartmentManagers(
        assignedDepartmentId,
        `A new issue "${issueWithImages.title}" has been routed to your department.`,
        issueWithImages.id
      );
    }

    return issueWithImages;
  }

  // ════════════════════════════════════════════════════════════════════════
  //  UPDATE ISSUE — Orchestrator
  // ════════════════════════════════════════════════════════════════════════

  /**
   * Updates an existing issue.
   *
   * Orchestration flow:
   *  1. Fetch & verify issue exists
   *  2. Authorize the caller against the issue
   *  3. Validate & sanitize the update DTO
   *  4. Early-return if nothing actually changed (idempotency)
   *  5. Upload new images (external, before transaction)
   *  6. Prisma $transaction { issue.update + auditLog.create }
   *  7. Delete old Cloudinary images (non-fatal)
   *  8. Dispatch notifications (non-fatal)
   *
   * @throws IssueServiceError  for 400/403/404 domain errors
   * @throws UploadValidationError  for image validation failures
   */
  static async updateIssue(
    id: string,
    updateData: Record<string, unknown>,
    newFiles: File[],
    user: UpdateUser,
    req: Request,
  ) {
    // 1. Fetch existing issue
    const existingIssue = await this.getExistingIssue(id);

    // 2. Authorize
    this.authorizeUpdate(user, existingIssue, updateData);

    // 3. Validate & build sanitized DTO
    const sanitizedData = await this.validateUpdate(existingIssue, updateData, user);

    // 3b. Validate assignment constraints (requires DB lookups)
    await this.validateAssignments(user, existingIssue, sanitizedData);

    // 4. Idempotency — skip if nothing changed
    if (this.isIdenticalUpdate(existingIssue, sanitizedData, newFiles)) {
      // Return the existing issue in the expected response shape
      const current = await prisma.issue.findUnique({
        where: { id },
        include: updateIssueInclude,
      });
      return current;
    }

    // 5. Upload new images (before transaction; external side-effect)
    let uploadedImages: CloudinaryUploadResult[] = [];
    if (newFiles.length > 0) {
      uploadedImages = await this.handleNewImages(newFiles);
    }

    // 6. Prisma transaction (issue update + image replacement + audit log)
    //    Old Cloudinary image cleanup also happens post-commit inside this method.
    let updatedIssue;
    try {
      updatedIssue = await this.updateDatabaseInTransaction(
        id, sanitizedData, uploadedImages, existingIssue, user, req
      );
    } catch (err) {
      // Transaction failed — clean up any newly uploaded Cloudinary images
      if (uploadedImages.length > 0) {
        await this.cleanupUploadedImages(uploadedImages);
      }
      throw err;
    }

    // 7. Dispatch notifications (non-fatal: log and continue)
    await this.dispatchNotifications(existingIssue, updatedIssue, sanitizedData, id);

    return updatedIssue;
  }

  // ════════════════════════════════════════════════════════════════════════
  //  Private helpers
  // ════════════════════════════════════════════════════════════════════════

  /** Fetch the issue or throw 404. */
  private static async getExistingIssue(id: string): Promise<ExistingIssueWithRelations> {
    const issue = await prisma.issue.findUnique({
      where: { id },
      include: { images: true, helpers: { select: { userId: true } } },
    });
    if (!issue) {
      throw new IssueServiceError(`Issue with ID ${id} not found`, 404);
    }
    return issue;
  }

  /**
   * Enforce authorization rules — preserves exact existing PATCH behavior.
   * Throws IssueServiceError (403) when the caller is not permitted.
   */
  private static authorizeUpdate(
    user: UpdateUser,
    existingIssue: ExistingIssueWithRelations,
    updateData: Record<string, unknown>,
  ) {
    if (user.role === 'STUDENT') {
      if (existingIssue.authorId !== user.id) {
        throw new IssueServiceError('You can only edit issues you reported.', 403);
      }
      if (existingIssue.status !== 'REPORTED') {
        throw new IssueServiceError(
          'Issues can only be edited while in REPORTED status before triage or assignment.',
          409
        );
      }

      const forbiddenKeys = [
        'status',
        'assignedDepartmentId',
        'assignedStaffId',
        'helperStaffIds',
        'internalNotes',
      ];
      if (forbiddenKeys.some((key) => updateData[key] !== undefined)) {
        throw new IssueServiceError(
          'Students can only edit report title, description, category, location, priority, or photos.',
          403
        );
      }
      return;
    }

    // General permission check (role + department ownership)
    if (!canUpdateIssue(user as Parameters<typeof canUpdateIssue>[0], existingIssue)) {
      throw new IssueServiceError(getIssueUpdateForbiddenMessage(user as Parameters<typeof getIssueUpdateForbiddenMessage>[0]), 403);
    }

    if (user.role === 'STAFF') {
      if (
        'title' in updateData ||
        'description' in updateData ||
        'category' in updateData ||
        'location' in updateData
      ) {
        throw new IssueServiceError(
          'Only admins or the original reporter before triage can edit report details.',
          403
        );
      }

      // Staff cannot route issues between departments
      if (
        'assignedDepartmentId' in updateData &&
        updateData.assignedDepartmentId !== existingIssue.assignedDepartmentId
      ) {
        throw new IssueServiceError('Only admins can route issues between departments.', 403);
      }

      // Only managers can assign technicians or assisting crew
      if (('assignedStaffId' in updateData || 'helperStaffIds' in updateData) && !user.isManager) {
        throw new IssueServiceError('Only department managers can assign technicians.', 403);
      }
    }
  }

  /**
   * Validate field values and enforce assignment constraints.
   * Returns a sanitized DTO containing only the fields that should be written.
   * Preserves exact existing PATCH validation logic.
   */
  private static async validateUpdate(
    existingIssue: ExistingIssueWithRelations,
    updateData: Record<string, unknown>,
    user?: UpdateUser,
  ): Promise<Record<string, unknown>> {
    const validated =
      user?.role === 'STUDENT'
        ? StudentUpdateIssueSchema.parse(updateData)
        : UpdateIssueSchema.parse(updateData);

    const sanitized: Record<string, unknown> = {};

    // Strip undefined values (field present but value is undefined → leave unchanged)
    for (const [key, value] of Object.entries(validated)) {
      if (value !== undefined) {
        sanitized[key] = value;
      }
    }

    return sanitized;
  }

  /**
   * Validate assignment constraints that require DB lookups.
   * Must be called after basic field validation.
   */
  private static async validateAssignments(
    user: UpdateUser,
    existingIssue: ExistingIssueWithRelations,
    sanitized: Record<string, unknown>,
  ) {
    if (user.role === 'STAFF') {
      const nextStaffId =
        'assignedStaffId' in sanitized
          ? (sanitized.assignedStaffId || null)
          : existingIssue.assignedStaffId;

      if ('assignedStaffId' in sanitized) {
        sanitized.assignedStaffId = nextStaffId;
        if (nextStaffId) {
          const staff = await prisma.user.findFirst({
            where: {
              id: nextStaffId as string,
              role: 'STAFF',
              departmentId: user.departmentId || undefined,
            },
            select: { id: true },
          });
          if (!staff) {
            throw new IssueServiceError('Assigned technician must belong to your department.', 403);
          }
        }
      }

      if ('helperStaffIds' in sanitized && Array.isArray(sanitized.helperStaffIds)) {
        const helperIds = Array.from(
          new Set(sanitized.helperStaffIds as string[])
        ).filter((uid) => uid !== nextStaffId);

        if (helperIds.length > 0) {
          const helpers = await prisma.user.findMany({
            where: {
              id: { in: helperIds },
              role: 'STAFF',
              departmentId: user.departmentId || undefined,
            },
            select: { id: true },
          });
          if (helpers.length !== helperIds.length) {
            throw new IssueServiceError('All assisting crew members must belong to your department.', 403);
          }
        }
        sanitized.helperStaffIds = helperIds;
      }
    } else if (user.role === 'ADMIN') {
      const nextDepartmentId =
        'assignedDepartmentId' in sanitized
          ? (sanitized.assignedDepartmentId || null)
          : existingIssue.assignedDepartmentId;
      const departmentChanged =
        'assignedDepartmentId' in sanitized &&
        nextDepartmentId !== existingIssue.assignedDepartmentId;
      const nextStaffId =
        'assignedStaffId' in sanitized
          ? (sanitized.assignedStaffId || null)
          : departmentChanged
            ? null
            : existingIssue.assignedStaffId;

      // Normalize the values exactly as the existing route does
      if ('assignedDepartmentId' in sanitized) {
        sanitized.assignedDepartmentId = nextDepartmentId;
      }
      if ('assignedStaffId' in sanitized || (departmentChanged && existingIssue.assignedStaffId)) {
        sanitized.assignedStaffId = nextStaffId;
      }

      if (nextStaffId && !nextDepartmentId) {
        throw new IssueServiceError('Assign a department before assigning staff.', 400);
      }

      if (nextDepartmentId && nextStaffId) {
        const [department, staff] = await Promise.all([
          prisma.department.findFirst({
            where: { id: nextDepartmentId as string, isOperational: true },
            select: { id: true },
          }),
          prisma.user.findFirst({
            where: { id: nextStaffId as string, role: 'STAFF', departmentId: nextDepartmentId as string },
            select: { id: true },
          }),
        ]);

        if (!department) {
          throw new IssueServiceError('Assigned department must exist and be operational.', 400);
        }
        if (!staff) {
          throw new IssueServiceError('Assigned staff must belong to the assigned department.', 400);
        }
      } else if (nextDepartmentId) {
        const department = await prisma.department.findFirst({
          where: { id: nextDepartmentId as string, isOperational: true },
          select: { id: true },
        });
        if (!department) {
          throw new IssueServiceError('Assigned department must exist and be operational.', 400);
        }
      }

      if ('helperStaffIds' in sanitized && Array.isArray(sanitized.helperStaffIds)) {
        const helperIds = Array.from(
          new Set(sanitized.helperStaffIds as string[])
        ).filter((uid) => uid !== nextStaffId);

        if (helperIds.length > 0 && !nextDepartmentId) {
          throw new IssueServiceError('Assign a department before assigning assisting crew.', 400);
        }

        if (helperIds.length > 0 && nextDepartmentId) {
          const helpers = await prisma.user.findMany({
            where: {
              id: { in: helperIds },
              role: 'STAFF',
              departmentId: nextDepartmentId as string,
            },
            select: { id: true },
          });
          if (helpers.length !== helperIds.length) {
            throw new IssueServiceError('All assisting crew members must belong to the assigned department.', 400);
          }
        }
        sanitized.helperStaffIds = helperIds;
      }
    }
  }

  /**
   * Determines if this PATCH would result in no meaningful changes.
   * Operates strictly on the sanitized DTO (post-validation) rather than the raw
   * update payload. This ensures we only compare allowed fields and avoid bugs
   * where unvalidated or extraneous raw values trigger false positive changes.
   */
  private static isIdenticalUpdate(
    existingIssue: ExistingIssueWithRelations,
    sanitizedData: Record<string, unknown>,
    newFiles: File[],
  ): boolean {
    // New images always constitute a change
    if (newFiles.length > 0) return false;

    // No fields to update
    if (Object.keys(sanitizedData).length === 0) return true;

    // Compare each supplied field against the existing value
    for (const [key, value] of Object.entries(sanitizedData)) {
      if (key === 'helperStaffIds') {
        const nextHelpers = Array.isArray(value) ? [...value].sort() : [];
        const existingHelpers = Array.isArray(existingIssue.helpers)
          ? existingIssue.helpers.map((h) => h.userId).sort()
          : [];
        if (
          nextHelpers.length !== existingHelpers.length ||
          nextHelpers.some((helperId, idx) => helperId !== existingHelpers[idx])
        ) {
          return false;
        }
        continue;
      }

      const existingValue = existingIssue[key as keyof typeof existingIssue];
      // Normalize: treat null and undefined as equivalent for comparison
      const normalizedNew = value ?? null;
      const normalizedExisting = existingValue ?? null;
      if (normalizedNew !== normalizedExisting) {
        return false;
      }
    }

    return true;
  }

  /**
   * Validate and upload new image files to Cloudinary.
   * Returns upload results. Throws UploadValidationError on failure.
   */
  private static async handleNewImages(files: File[]): Promise<CloudinaryUploadResult[]> {
    const validFiles = validateIssueImageFiles(files);
    const uploadPromises = validFiles.map(async (file) => {
      const bytes = await file.arrayBuffer();
      return uploadImageBuffer(Buffer.from(bytes), 'smart-campus/issues');
    });
    return Promise.all(uploadPromises);
  }

  /**
   * Atomic database mutation: updates the issue, replaces image records
   * (if new images were uploaded), and creates an audit log — all inside
   * a single Prisma $transaction.
   *
   * Returns the authoritative updatedIssue from the committed transaction.
   */
  private static async updateDatabaseInTransaction(
    id: string,
    sanitizedData: Record<string, unknown>,
    uploadedImages: CloudinaryUploadResult[],
    existingIssue: ExistingIssueWithRelations,
    user: UpdateUser,
    req: Request,
  ) {
    // Capture old image records for post-transaction Cloudinary cleanup
    const oldImageRecords = existingIssue.images || [];
    const { helperStaffIds, ...issueFields } = sanitizedData as {
      helperStaffIds?: string[];
      [key: string]: unknown;
    };

    const updatedIssue = await prisma.$transaction(async (tx) => {
      // Replace image set atomically if new images were uploaded
      if (uploadedImages.length > 0) {
        await this.replaceIssueImagesInTransaction(tx, id, uploadedImages);
      }

      // Sync assisting crew (IssueHelper) atomically when supplied or when lead/dept changes
      if (Array.isArray(helperStaffIds)) {
        await tx.issueHelper.deleteMany({ where: { issueId: id } });
        if (helperStaffIds.length > 0) {
          await tx.issueHelper.createMany({
            data: helperStaffIds.map((userId) => ({ issueId: id, userId })),
            skipDuplicates: true,
          });
        }
      } else if (
        'assignedDepartmentId' in issueFields &&
        issueFields.assignedDepartmentId !== existingIssue.assignedDepartmentId
      ) {
        await tx.issueHelper.deleteMany({ where: { issueId: id } });
      } else if (typeof issueFields.assignedStaffId === 'string') {
        await tx.issueHelper.deleteMany({
          where: { issueId: id, userId: issueFields.assignedStaffId },
        });
      }

      // Update the issue
      const issue = await tx.issue.update({
        where: { id },
        data: issueFields as Prisma.IssueUpdateInput,
        include: updateIssueInclude,
      });

      // Create audit log for admin, staff, and student edits (inside transaction for atomicity)
      if (user.role === 'ADMIN' || user.role === 'STAFF' || user.role === 'STUDENT') {
        await this.createAuditLogForUpdate(tx, user, id, sanitizedData, existingIssue, issue, req);
      }

      return issue;
    });

    // Post-transaction: clean up old Cloudinary images (non-fatal)
    if (uploadedImages.length > 0 && oldImageRecords.length > 0) {
      await this.cleanupOldImages(oldImageRecords);
    }

    return updatedIssue;
  }

  /**
   * Replace image set atomically within an existing Prisma transaction.
   */
  private static async replaceIssueImagesInTransaction(
    tx: Prisma.TransactionClient,
    id: string,
    uploadedImages: CloudinaryUploadResult[]
  ) {
    await tx.issueImage.deleteMany({ where: { issueId: id } });
    await tx.issueImage.createMany({
      data: uploadedImages.map((img) => ({
        secure_url: img.url,
        public_id: img.publicId,
        issueId: id,
      })),
    });
  }

  /**
   * Creates an audit log record within an existing Prisma transaction.
   */
  private static async createAuditLogForUpdate(
    tx: Prisma.TransactionClient,
    user: UpdateUser,
    id: string,
    sanitizedData: Record<string, unknown>,
    existingIssue: ExistingIssueWithRelations,
    issue: Prisma.IssueGetPayload<{ include: typeof updateIssueInclude }>,
    req: Request
  ) {
    const action =
      user.role === 'ADMIN'
        ? 'admin.issue.update'
        : user.role === 'STAFF'
          ? 'staff.issue.update'
          : 'student.issue.update';
    await tx.auditLog.create({
      data: {
        actorId: user.id,
        action,
        targetType: 'Issue',
        targetId: id,
        metadata: JSON.parse(JSON.stringify({
          title: issue.title,
          changedFields: Object.keys(sanitizedData),
          before: {
            title: existingIssue.title,
            category: existingIssue.category,
            location: existingIssue.location,
            status: existingIssue.status,
            priority: existingIssue.priority,
            assignedDepartmentId: existingIssue.assignedDepartmentId,
            assignedStaffId: existingIssue.assignedStaffId,
            helperStaffIds: (existingIssue.helpers ?? []).map((h) => h.userId),
          },
          after: {
            title: issue.title,
            category: issue.category,
            location: issue.location,
            status: issue.status,
            priority: issue.priority,
            assignedDepartmentId: issue.assignedDepartmentId,
            assignedStaffId: issue.assignedStaffId,
            helperStaffIds: (issue.helpers ?? []).map((h) => h.userId),
          },
        })),
        ipAddress: getClientIp(req),
        userAgent: req.headers.get('user-agent'),
      },
    });
  }

  /**
   * Delete old Cloudinary images. Failures are logged but never
   * cause a successful issue update to be reported as failed.
   */
  private static async cleanupOldImages(
    oldImages: Array<{ public_id: string }>,
  ) {
    // ⚡ Bolt: Optimized to use deleteImagesBulk to avoid N+1 API calls when deleting multiple images
    if (oldImages.length > 0) {
      try {
        await deleteImagesBulk(oldImages.map(img => img.public_id));
      } catch (err) {
        console.error('Failed to cleanup old Cloudinary images in bulk:', err);
      }
    }
  }

  /**
   * Delete newly uploaded images when a transaction fails, to prevent
   * orphaned Cloudinary assets.
   */
  private static async cleanupUploadedImages(
    uploaded: CloudinaryUploadResult[],
  ) {
    // ⚡ Bolt: Optimized to use deleteImagesBulk to avoid N+1 API calls when deleting multiple images
    if (uploaded.length > 0) {
      try {
        await deleteImagesBulk(uploaded.map(img => img.publicId));
      } catch (err) {
        console.error('Failed to cleanup uploaded Cloudinary images in bulk:', err);
      }
    }
  }

  /**
   * Dispatch notifications based on what changed.
   * Uses the authoritative updatedIssue from the committed transaction.
   * Failures are logged but never cause a successful update to fail.
   */
  private static async dispatchNotifications(
    existingIssue: ExistingIssueWithRelations,
    updatedIssue: Prisma.IssueGetPayload<{ include: typeof updateIssueInclude }>,
    sanitizedData: Record<string, unknown>,
    issueId: string,
  ) {
    try {
      // Status change → notify the issue author
      if (sanitizedData.status && updatedIssue.authorId) {
        let message = '';
        if (sanitizedData.status === 'ASSIGNED') message = 'Your report has been assigned.';
        else if (sanitizedData.status === 'IN_PROGRESS') message = 'Your report is now in progress.';
        else if (sanitizedData.status === 'RESOLVED') message = 'Your report has been resolved.';
        else if (sanitizedData.status === 'VERIFICATION') message = 'Your report has been marked as fixed. Please verify.';
        else if (sanitizedData.status === 'REJECTED') message = 'Your report has been rejected.';

        if (message) {
          await createNotification(updatedIssue.authorId, message, issueId);
        }
      }

      // Staff assignment → notify the assigned technician
      if (sanitizedData.assignedStaffId && sanitizedData.assignedStaffId !== existingIssue.assignedStaffId) {
        await createNotification(
          sanitizedData.assignedStaffId as string,
          `You have been assigned as Lead Technician on "${updatedIssue.title}"`,
          issueId
        );
      }

      // Assisting crew added → notify newly added helpers
      if (Array.isArray(sanitizedData.helperStaffIds)) {
        const previousHelperIds = new Set(existingIssue.helpers.map((h) => h.userId));
        const addedHelperIds = (sanitizedData.helperStaffIds as string[]).filter(
          (uid) => !previousHelperIds.has(uid)
        );
        await Promise.all(
          addedHelperIds.map((uid) =>
            createNotification(
              uid,
              `You have been added as assisting crew on "${updatedIssue.title}"`,
              issueId
            )
          )
        );
      }

      // Department routing → notify department managers
      if (sanitizedData.assignedDepartmentId) {
        await notifyDepartmentManagers(
          sanitizedData.assignedDepartmentId as string,
          `The issue "${updatedIssue.title}" has been manually routed to your department.`,
          issueId
        );
      }
    } catch (err) {
      console.error('Failed to dispatch notifications for issue update:', err);
    }
  }
}

