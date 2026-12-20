-- AlterTable Issue: denormalize active work blocker fields from AuditLog
ALTER TABLE "Issue"
  ADD COLUMN "activeBlockerReason" TEXT,
  ADD COLUMN "activeBlockerEtaNote" TEXT,
  ADD COLUMN "activeBlockerSetAt" TIMESTAMP(3),
  ADD COLUMN "activeBlockerSetById" TEXT,
  ADD COLUMN "activeBlockerSetByName" TEXT;

-- Backfill active work blockers for eligible open issues from the latest AuditLog entry
UPDATE "Issue" i
SET
  "activeBlockerReason" = latest."metadata"->>'reason',
  "activeBlockerEtaNote" = NULLIF(BTRIM(COALESCE(latest."metadata"->>'etaNote', '')), ''),
  "activeBlockerSetAt" = latest."createdAt",
  "activeBlockerSetById" = latest."actorId",
  "activeBlockerSetByName" = COALESCE(
    NULLIF(BTRIM(COALESCE(u."name", '')), ''),
    NULLIF(BTRIM(COALESCE(latest."metadata"->>'setByName', '')), '')
  )
FROM (
  SELECT DISTINCT ON ("targetId")
    "targetId",
    "action",
    "metadata",
    "actorId",
    "createdAt"
  FROM "AuditLog"
  WHERE "targetType" = 'Issue'
    AND "targetId" IS NOT NULL
    AND "action" IN ('issue.blocker.set', 'issue.blocker.cleared')
  ORDER BY "targetId", "createdAt" DESC
) latest
LEFT JOIN "User" u ON u."id" = latest."actorId"
WHERE i."id" = latest."targetId"
  AND latest."action" = 'issue.blocker.set'
  AND i."status" IN ('REPORTED', 'ASSIGNED', 'IN_PROGRESS')
  AND latest."metadata"->>'reason' IN (
    'WAITING_PARTS',
    'EXTERNAL_VENDOR',
    'ACCESS_LOCKED',
    'SAFETY_ISOLATION'
  );

-- CreateIndex Issue
CREATE INDEX "Issue_status_createdAt_idx" ON "Issue"("status", "createdAt");
CREATE INDEX "Issue_assignedDepartmentId_status_createdAt_idx" ON "Issue"("assignedDepartmentId", "status", "createdAt");
CREATE INDEX "Issue_assignedStaffId_status_idx" ON "Issue"("assignedStaffId", "status");
CREATE INDEX "Issue_authorId_createdAt_idx" ON "Issue"("authorId", "createdAt");
CREATE INDEX "Issue_priority_status_idx" ON "Issue"("priority", "status");
CREATE INDEX "Issue_category_status_idx" ON "Issue"("category", "status");
CREATE INDEX "Issue_createdAt_idx" ON "Issue"("createdAt");
CREATE INDEX "Issue_updatedAt_idx" ON "Issue"("updatedAt");
CREATE INDEX "Issue_activeBlockerReason_idx" ON "Issue"("activeBlockerReason");

-- CreateIndex Comment
CREATE INDEX "Comment_issueId_createdAt_idx" ON "Comment"("issueId", "createdAt");

-- CreateIndex AuditLog
CREATE INDEX "AuditLog_targetType_action_targetId_createdAt_idx" ON "AuditLog"("targetType", "action", "targetId", "createdAt");

-- CreateIndex IssueImpact & Upvote
CREATE INDEX "IssueImpact_issueId_idx" ON "IssueImpact"("issueId");
CREATE INDEX "Upvote_issueId_idx" ON "Upvote"("issueId");
