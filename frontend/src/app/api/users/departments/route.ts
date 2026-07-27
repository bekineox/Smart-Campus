import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getAuthUser } from '@/lib/auth';

export async function POST(req: Request) {
  const user = await getAuthUser(req);
  if (!user || user.role !== 'ADMIN') {
    return NextResponse.json({ message: 'Forbidden' }, { status: 403 });
  }

  try {
    const body = await req.json();
    if (!body.name) {
      return NextResponse.json({ message: 'Department name is required' }, { status: 400 });
    }

    const dept = await prisma.department.create({
      data: { name: body.name, isOperational: true },
    });

    return NextResponse.json(dept, { status: 201 });
  } catch (error: any) {
    return NextResponse.json({ message: error.message || 'Failed to create department' }, { status: 500 });
  }
}
