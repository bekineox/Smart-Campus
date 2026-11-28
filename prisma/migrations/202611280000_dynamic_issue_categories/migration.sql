-- AlterTable: convert IssueCategory enum columns to TEXT so operational departments define flexible categories
ALTER TABLE "Issue" ALTER COLUMN "category" TYPE TEXT USING "category"::text;
ALTER TABLE "PreventiveSchedule" ALTER COLUMN "category" TYPE TEXT USING "category"::text;
ALTER TABLE "CategoryRoutingRule" ALTER COLUMN "category" TYPE TEXT USING "category"::text;

-- DropEnum
DROP TYPE IF EXISTS "IssueCategory";
