-- CreateEnum
CREATE TYPE "PreventiveStatus" AS ENUM ('ACTIVE', 'PAUSED', 'DISMISSED');

-- CreateTable
CREATE TABLE "PreventiveSchedule" (
    "id" TEXT NOT NULL,
    "fingerprintKey" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "category" "IssueCategory" NOT NULL,
    "priority" "Priority" NOT NULL DEFAULT 'MEDIUM',
    "location" TEXT NOT NULL,
    "latitude" DOUBLE PRECISION,
    "longitude" DOUBLE PRECISION,
    "departmentId" TEXT,
    "assignedStaffId" TEXT,
    "createdById" TEXT,
    "intervalDays" INTEGER NOT NULL DEFAULT 30,
    "sourceIssueCount" INTEGER NOT NULL DEFAULT 0,
    "status" "PreventiveStatus" NOT NULL DEFAULT 'ACTIVE',
    "nextDueAt" TIMESTAMP(3) NOT NULL,
    "lastGeneratedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "PreventiveSchedule_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "PreventiveSchedule_fingerprintKey_key" ON "PreventiveSchedule"("fingerprintKey");

-- CreateIndex
CREATE INDEX "PreventiveSchedule_departmentId_status_idx" ON "PreventiveSchedule"("departmentId", "status");

-- CreateIndex
CREATE INDEX "PreventiveSchedule_status_nextDueAt_idx" ON "PreventiveSchedule"("status", "nextDueAt");

-- AddForeignKey
ALTER TABLE "PreventiveSchedule" ADD CONSTRAINT "PreventiveSchedule_departmentId_fkey" FOREIGN KEY ("departmentId") REFERENCES "Department"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PreventiveSchedule" ADD CONSTRAINT "PreventiveSchedule_assignedStaffId_fkey" FOREIGN KEY ("assignedStaffId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PreventiveSchedule" ADD CONSTRAINT "PreventiveSchedule_createdById_fkey" FOREIGN KEY ("createdById") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;
