import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getAuthUser } from '@/lib/auth';

export async function PATCH(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const user = await getAuthUser(req);
  if (!user || user.role !== 'ADMIN') {
    return NextResponse.json({ message: 'Forbidden' }, { status: 403 });
  }

  const { id } = await params;
  const body = await req.json();

  const updateData: any = {};
  if (body.role !== undefined) updateData.role = body.role;
  if (body.isManager !== undefined) updateData.isManager = body.isManager;
  if (body.departmentId !== undefined) updateData.departmentId = body.departmentId;

  try {
    const updated = await prisma.user.update({
      where: { id },
      data: updateData,
      include: { department: true },
    });
    return NextResponse.json(updated);
  } catch (error: any) {
    return NextResponse.json({ message: error.message || 'Failed to update user' }, { status: 500 });
  }
}
