-- AlterTable
ALTER TABLE "Issue" ADD COLUMN "escalatedAt" TIMESTAMP(3),
ADD COLUMN "escalationCount" INTEGER NOT NULL DEFAULT 0;

-- CreateTable
CREATE TABLE "CategoryRoutingRule" (
    "id" TEXT NOT NULL,
    "category" "IssueCategory" NOT NULL,
    "departmentId" TEXT,
    "autoAssign" BOOLEAN NOT NULL DEFAULT true,
    "updatedById" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "CategoryRoutingRule_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "CategoryRoutingRule_category_key" ON "CategoryRoutingRule"("category");

-- AddForeignKey
ALTER TABLE "CategoryRoutingRule" ADD CONSTRAINT "CategoryRoutingRule_departmentId_fkey" FOREIGN KEY ("departmentId") REFERENCES "Department"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CategoryRoutingRule" ADD CONSTRAINT "CategoryRoutingRule_updatedById_fkey" FOREIGN KEY ("updatedById") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;
