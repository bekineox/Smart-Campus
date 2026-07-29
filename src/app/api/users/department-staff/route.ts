import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getAuthUser } from '@/lib/auth';

export async function GET(req: Request) {
  const user = await getAuthUser(req);
  if (!user || user.role !== 'STAFF' || !user.isManager) {
    return NextResponse.json({ message: 'Only department managers can list department staff.' }, { status: 403 });
  }

  if (!user.departmentId) {
    return NextResponse.json([]);
  }

  const staff = await prisma.user.findMany({
    where: {
      role: 'STAFF',
      departmentId: user.departmentId,
      isManager: false,
    },
    select: {
      id: true,
      name: true,
      email: true,
    },
    orderBy: { name: 'asc' },
  });

  return NextResponse.json(staff);
}
