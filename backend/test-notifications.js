const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function main() {
  const notifications = await prisma.notification.findMany();
  console.log("All notifications:", JSON.stringify(notifications, null, 2));

  const announcements = await prisma.notification.groupBy({
    by: ['message'],
    where: { issueId: null },
    _count: true
  });
  console.log("\nGrouped announcements:", JSON.stringify(announcements, null, 2));
}

main().catch(e => console.error(e)).finally(() => prisma.$disconnect());
