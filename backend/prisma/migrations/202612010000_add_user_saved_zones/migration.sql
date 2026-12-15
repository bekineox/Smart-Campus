-- AlterTable
ALTER TABLE "User" ADD COLUMN IF NOT EXISTS "savedZones" TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[];

-- Backfill legacy savedZones preferences previously stored in AuditLog
UPDATE "User" u
SET "savedZones" = sub.zones
FROM (
  SELECT DISTINCT ON ("targetId")
    "targetId",
    ARRAY(SELECT jsonb_array_elements_text("metadata"->'savedZones')) AS zones
  FROM "AuditLog"
  WHERE "targetType" = 'User'
    AND "action" = 'student.preferences.saved_zones'
    AND jsonb_typeof("metadata"->'savedZones') = 'array'
  ORDER BY "targetId", "createdAt" DESC
) sub
WHERE u."id" = sub."targetId"
  AND cardinality(u."savedZones") = 0;
