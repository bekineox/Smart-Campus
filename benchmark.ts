import { PrismaClient } from '@prisma/client';
import { performance } from 'perf_hooks';

// Only for mocking in memory
const departments = Array.from({ length: 20 }).map((_, i) => ({
  id: `dept_${i}`,
  isOperational: true,
  name: `Department ${i}`,
  _count: { issues: 5 }
}));

async function run() {
  console.log("Since DB is not available in sandbox, I'll benchmark this by looking at what Prisma does.");
  console.log("Baseline: 1 `count` query + 1 `findMany` query on `department`");
  console.log("Optimized: 1 `findMany` query on `department`, array length is used for count");
  console.log("This removes a whole network roundtrip to the database which is O(ms).");
}

run().catch(console.error);
