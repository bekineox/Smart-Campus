-- CreateTable
CREATE TABLE "UnionNewsletterSubscriber" (
    "id" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'SUBSCRIBED',
    "source" TEXT NOT NULL DEFAULT 'news-archive',
    "unsubscribeToken" TEXT NOT NULL,
    "subscribedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "unsubscribedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "UnionNewsletterSubscriber_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "UnionNewsletterSubscriber_email_key" ON "UnionNewsletterSubscriber"("email");

-- CreateIndex
CREATE UNIQUE INDEX "UnionNewsletterSubscriber_unsubscribeToken_key" ON "UnionNewsletterSubscriber"("unsubscribeToken");

-- CreateIndex
CREATE INDEX "UnionNewsletterSubscriber_status_createdAt_idx" ON "UnionNewsletterSubscriber"("status", "createdAt");
