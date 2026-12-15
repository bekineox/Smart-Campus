-- CreateTable
CREATE TABLE "SlaPolicy" (
    "id" TEXT NOT NULL DEFAULT 'default',
    "criticalHours" INTEGER NOT NULL DEFAULT 4,
    "highHours" INTEGER NOT NULL DEFAULT 24,
    "mediumHours" INTEGER NOT NULL DEFAULT 72,
    "lowHours" INTEGER NOT NULL DEFAULT 168,
    "verificationReminderHours" INTEGER NOT NULL DEFAULT 48,
    "autoCloseVerificationHours" INTEGER NOT NULL DEFAULT 120,
    "autoBumpPriorityOnSweep" BOOLEAN NOT NULL DEFAULT true,
    "lastSweepAt" TIMESTAMP(3),
    "lastSweepSummary" JSONB,
    "updatedById" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "SlaPolicy_pkey" PRIMARY KEY ("id")
);

-- AddForeignKey
ALTER TABLE "SlaPolicy" ADD CONSTRAINT "SlaPolicy_updatedById_fkey" FOREIGN KEY ("updatedById") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;
