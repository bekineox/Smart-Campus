-- AlterTable
ALTER TABLE "Issue" ADD COLUMN "verificationStartedAt" TIMESTAMP(3);

-- Backfill existing issues currently awaiting verification
UPDATE "Issue"
SET "verificationStartedAt" = "updatedAt"
WHERE "status" = 'VERIFICATION' AND "verificationStartedAt" IS NULL;
