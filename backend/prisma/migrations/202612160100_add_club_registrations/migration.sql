-- AlterTable
ALTER TABLE "UnionClub" ADD COLUMN "registrationOpen" BOOLEAN NOT NULL DEFAULT true;

-- CreateTable
CREATE TABLE "UnionClubRegistration" (
    "id" TEXT NOT NULL,
    "clubId" TEXT,
    "clubSlug" TEXT NOT NULL,
    "clubName" TEXT NOT NULL,
    "studentName" TEXT NOT NULL,
    "studentIdCode" TEXT NOT NULL,
    "department" TEXT NOT NULL,
    "yearLevel" TEXT NOT NULL DEFAULT '1st Year',
    "phone" TEXT,
    "email" TEXT,
    "interestNote" TEXT,
    "status" TEXT NOT NULL DEFAULT 'PENDING',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "UnionClubRegistration_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "UnionClubRegistration_clubId_createdAt_idx" ON "UnionClubRegistration"("clubId", "createdAt");

-- CreateIndex
CREATE INDEX "UnionClubRegistration_clubSlug_createdAt_idx" ON "UnionClubRegistration"("clubSlug", "createdAt");

-- CreateIndex
CREATE INDEX "UnionClubRegistration_status_createdAt_idx" ON "UnionClubRegistration"("status", "createdAt");

-- AddForeignKey
ALTER TABLE "UnionClubRegistration" ADD CONSTRAINT "UnionClubRegistration_clubId_fkey" FOREIGN KEY ("clubId") REFERENCES "UnionClub"("id") ON DELETE CASCADE ON UPDATE CASCADE;
