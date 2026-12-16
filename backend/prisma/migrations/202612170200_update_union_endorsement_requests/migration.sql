-- AlterTable: make opportunityId nullable and store opportunitySlug/opportunityTitle
ALTER TABLE "UnionEndorsementRequest" ALTER COLUMN "opportunityId" DROP NOT NULL;

ALTER TABLE "UnionEndorsementRequest"
ADD COLUMN "opportunitySlug" TEXT,
ADD COLUMN "opportunityTitle" TEXT;

-- Backfill existing rows from UnionOpportunity
UPDATE "UnionEndorsementRequest" r
SET
  "opportunitySlug" = COALESCE(o."slug", r."opportunityId", 'opportunity'),
  "opportunityTitle" = COALESCE(o."title", 'Student Opportunity')
FROM "UnionOpportunity" o
WHERE r."opportunityId" = o."id";

UPDATE "UnionEndorsementRequest"
SET
  "opportunitySlug" = COALESCE("opportunitySlug", 'opportunity'),
  "opportunityTitle" = COALESCE("opportunityTitle", 'Student Opportunity')
WHERE "opportunitySlug" IS NULL OR "opportunityTitle" IS NULL;

ALTER TABLE "UnionEndorsementRequest"
ALTER COLUMN "opportunitySlug" SET NOT NULL,
ALTER COLUMN "opportunityTitle" SET NOT NULL;

-- CreateIndex
CREATE INDEX "UnionEndorsementRequest_opportunitySlug_createdAt_idx" ON "UnionEndorsementRequest"("opportunitySlug", "createdAt");

-- CreateIndex
CREATE INDEX "UnionEndorsementRequest_status_createdAt_idx" ON "UnionEndorsementRequest"("status", "createdAt");
