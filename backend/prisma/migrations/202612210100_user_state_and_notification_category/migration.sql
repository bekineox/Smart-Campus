-- CreateEnum
CREATE TYPE "NotificationCategory" AS ENUM (
  'ISSUE_STATUS',
  'COMMENT_MENTION',
  'BUILDING_WATCH',
  'VERIFICATION',
  'ANNOUNCEMENT'
);

-- AlterTable User: move mutable user state out of AuditLog
ALTER TABLE "User"
  ADD COLUMN "hasPassword" BOOLEAN NOT NULL DEFAULT true,
  ADD COLUMN "notificationPreferences" JSONB;

-- Backfill Google-only users who never set/changed/reset a password
UPDATE "User" u
SET "hasPassword" = false
WHERE EXISTS (
  SELECT 1
  FROM "AuditLog" a
  WHERE a."targetType" = 'User'
    AND a."targetId" = u."id"
    AND a."action" = 'auth.google.account_created'
)
AND NOT EXISTS (
  SELECT 1
  FROM "AuditLog" a
  WHERE a."targetType" = 'User'
    AND a."targetId" = u."id"
    AND a."action" IN ('auth.password_set', 'auth.password_changed', 'auth.password_reset')
);

-- Backfill latest notification preferences per user
UPDATE "User" u
SET "notificationPreferences" = latest."metadata"
FROM (
  SELECT DISTINCT ON ("targetId") "targetId", "metadata"
  FROM "AuditLog"
  WHERE "targetType" = 'User'
    AND "action" = 'student.preferences.notifications'
    AND "metadata" IS NOT NULL
  ORDER BY "targetId", "createdAt" DESC
) latest
WHERE u."id" = latest."targetId";

-- AlterTable Notification: typed category enum + indexes
ALTER TABLE "Notification"
  ADD COLUMN "category" "NotificationCategory" NOT NULL DEFAULT 'ISSUE_STATUS';

CREATE INDEX "Notification_userId_read_createdAt_idx" ON "Notification"("userId", "read", "createdAt");
CREATE INDEX "Notification_userId_category_createdAt_idx" ON "Notification"("userId", "category", "createdAt");

-- CreateIndex Issue: spatial coordinate lookup index
CREATE INDEX "Issue_latitude_longitude_idx" ON "Issue"("latitude", "longitude");
