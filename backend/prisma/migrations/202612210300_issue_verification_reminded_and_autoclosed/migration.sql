-- AlterTable Issue: separate verification reminder cooldown and auto-close marker
ALTER TABLE "Issue"
  ADD COLUMN "verificationRemindedAt" TIMESTAMP(3),
  ADD COLUMN "autoClosedAt" TIMESTAMP(3);

-- Backfill autoClosedAt for issues previously auto-closed via resolutionFeedback text
UPDATE "Issue"
SET "autoClosedAt" = "updatedAt"
WHERE "status" = 'RESOLVED'
  AND "autoClosedAt" IS NULL
  AND "resolutionFeedback" LIKE 'Auto-closed after % verification window elapsed without dispute.';
