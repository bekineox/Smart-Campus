import { PrismaClient } from '@prisma/client';
const prisma = new PrismaClient();

async function runBenchmark() {
  const startOld = performance.now();

  const departments = await prisma.department.findMany({
    where: { isOperational: true },
    include: {
      issues: {
        where: { status: 'RESOLVED' },
        select: { createdAt: true, updatedAt: true },
      },
      _count: {
        select: {
          issues: {
            where: {
              status: {
                in: ['REPORTED', 'ASSIGNED', 'IN_PROGRESS', 'VERIFICATION'],
              },
            },
          },
        },
      },
    }
  });

  const mappedDepartments = departments.map((dept) => {
    let avgResHours = 'N/A';
    if (dept.issues.length > 0) {
      const totalMs = dept.issues.reduce(
        (acc, issue) =>
          acc + (issue.updatedAt.getTime() - issue.createdAt.getTime()),
        0,
      );
      const avgMs = totalMs / dept.issues.length;
      avgResHours = Math.round(avgMs / (1000 * 60 * 60)) + 'h';
    }
    return { id: dept.id, avgResHours };
  });

  const endOld = performance.now();
  console.log('Old approach time:', endOld - startOld, 'ms');

  const startNew = performance.now();

  const departmentsNew = await prisma.department.findMany({
    where: { isOperational: true },
    include: {
      _count: {
        select: {
          issues: {
            where: {
              status: {
                in: ['REPORTED', 'ASSIGNED', 'IN_PROGRESS', 'VERIFICATION'],
              },
            },
          },
        },
      },
    },
    orderBy: { name: 'asc' },
  });

  // Use raw SQL to get average resolution time by department in a single query
  // This calculates the average difference in milliseconds directly in Postgres
  // avoiding the need to transfer all resolved issues to Node.js memory.
  const deptAvgResolutionRaw = await prisma.$queryRaw<Array<{ departmentId: string, avgResolutionMs: number }>>`
    SELECT
      "assignedDepartmentId" as "departmentId",
      AVG(EXTRACT(EPOCH FROM ("updatedAt" - "createdAt")) * 1000) as "avgResolutionMs"
    FROM "Issue"
    WHERE "status" = 'RESOLVED' AND "assignedDepartmentId" IS NOT NULL
    GROUP BY "assignedDepartmentId"
  `;

  const avgMap = new Map<string, number>();
  for (const row of deptAvgResolutionRaw) {
    avgMap.set(row.departmentId, Number(row.avgResolutionMs));
  }

  const mappedDepartmentsNew = departmentsNew.map((dept) => {
    let avgResHours = 'N/A';
    const avgMs = avgMap.get(dept.id);
    if (avgMs !== undefined && avgMs !== null && !isNaN(avgMs)) {
      avgResHours = Math.round(avgMs / (1000 * 60 * 60)) + 'h';
    }

    return {
      id: dept.id,
      avgResHours,
    };
  });

  const endNew = performance.now();
  console.log('New approach time:', endNew - startNew, 'ms');
}

async function main() {
}
main();
