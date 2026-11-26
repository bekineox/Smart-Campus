import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

export async function GET() {
  const departments = await prisma.department.findMany({
    orderBy: { name: 'asc' },
    include: {
      _count: {
        select: {
          staff: true,
          issues: {
            where: {
              status: {
                notIn: ['RESOLVED', 'REJECTED'],
              },
            },
          },
        },
      },
    },
  });
  return NextResponse.json(departments);
}
