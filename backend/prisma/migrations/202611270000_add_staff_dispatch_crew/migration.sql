-- CreateEnum
CREATE TYPE "StaffAvailability" AS ENUM ('AVAILABLE', 'ON_SITE', 'OFF_DUTY');

-- AlterTable
ALTER TABLE "User"
ADD COLUMN "availability" "StaffAvailability" NOT NULL DEFAULT 'AVAILABLE',
ADD COLUMN "specialty" TEXT;

-- CreateTable
CREATE TABLE "IssueHelper" (
  "id" TEXT NOT NULL,
  "issueId" TEXT NOT NULL,
  "userId" TEXT NOT NULL,
  "assignedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

  CONSTRAINT "IssueHelper_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "IssueHelper_issueId_userId_key" ON "IssueHelper"("issueId", "userId");
CREATE INDEX "IssueHelper_issueId_idx" ON "IssueHelper"("issueId");
CREATE INDEX "IssueHelper_userId_idx" ON "IssueHelper"("userId");

-- AddForeignKey
ALTER TABLE "IssueHelper"
ADD CONSTRAINT "IssueHelper_issueId_fkey"
FOREIGN KEY ("issueId") REFERENCES "Issue"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "IssueHelper"
ADD CONSTRAINT "IssueHelper_userId_fkey"
FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
