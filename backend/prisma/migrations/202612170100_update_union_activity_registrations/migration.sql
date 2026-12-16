-- AlterTable: make activityId nullable and store activitySlug/activityTitle
ALTER TABLE "UnionActivityRegistration" ALTER COLUMN "activityId" DROP NOT NULL;

ALTER TABLE "UnionActivityRegistration"
ADD COLUMN "activitySlug" TEXT,
ADD COLUMN "activityTitle" TEXT;

-- Backfill existing rows from UnionActivity
UPDATE "UnionActivityRegistration" r
SET
  "activitySlug" = COALESCE(a."slug", r."activityId", 'activity'),
  "activityTitle" = COALESCE(a."title", 'Campus Activity')
FROM "UnionActivity" a
WHERE r."activityId" = a."id";

UPDATE "UnionActivityRegistration"
SET
  "activitySlug" = COALESCE("activitySlug", 'activity'),
  "activityTitle" = COALESCE("activityTitle", 'Campus Activity')
WHERE "activitySlug" IS NULL OR "activityTitle" IS NULL;

ALTER TABLE "UnionActivityRegistration"
ALTER COLUMN "activitySlug" SET NOT NULL,
ALTER COLUMN "activityTitle" SET NOT NULL;

-- CreateIndex
CREATE INDEX "UnionActivityRegistration_activitySlug_createdAt_idx" ON "UnionActivityRegistration"("activitySlug", "createdAt");

-- CreateIndex
CREATE INDEX "UnionActivityRegistration_status_createdAt_idx" ON "UnionActivityRegistration"("status", "createdAt");
