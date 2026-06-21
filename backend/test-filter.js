const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function main() {
  const count = await prisma.notification.groupBy({
    by: ['message', 'createdAt'],
    where: { 
      issueId: null,
      NOT: {
        OR: [
          { message: { startsWith: 'Your report' } },
          { message: { startsWith: 'You have been assigned' } },
          { message: { startsWith: 'New issue assigned' } }
        ]
      }
    }
  }).then(res => res.length);
  console.log("Filtered count:", count);
}

main().catch(e => console.error(e)).finally(() => prisma.$disconnect());
