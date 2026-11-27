-- CreateEnum
CREATE TYPE "AdvisoryAudience" AS ENUM ('ALL', 'STUDENTS', 'STAFF', 'MANAGERS', 'DEPARTMENT');

-- CreateEnum
CREATE TYPE "AdvisorySeverity" AS ENUM ('INFO', 'MAINTENANCE', 'EMERGENCY');

-- CreateTable
CREATE TABLE "CampusAdvisory" (
    "id" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "message" TEXT NOT NULL,
    "audience" "AdvisoryAudience" NOT NULL DEFAULT 'ALL',
    "severity" "AdvisorySeverity" NOT NULL DEFAULT 'INFO',
    "departmentId" TEXT,
    "pinBanner" BOOLEAN NOT NULL DEFAULT false,
    "expiresAt" TIMESTAMP(3),
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "recipientCount" INTEGER NOT NULL DEFAULT 0,
    "createdById" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "CampusAdvisory_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "CampusAdvisory_isActive_pinBanner_expiresAt_idx" ON "CampusAdvisory"("isActive", "pinBanner", "expiresAt");

-- CreateIndex
CREATE INDEX "CampusAdvisory_audience_departmentId_idx" ON "CampusAdvisory"("audience", "departmentId");

-- CreateIndex
CREATE INDEX "CampusAdvisory_createdAt_idx" ON "CampusAdvisory"("createdAt");

-- AddForeignKey
ALTER TABLE "CampusAdvisory" ADD CONSTRAINT "CampusAdvisory_departmentId_fkey" FOREIGN KEY ("departmentId") REFERENCES "Department"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CampusAdvisory" ADD CONSTRAINT "CampusAdvisory_createdById_fkey" FOREIGN KEY ("createdById") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;
