import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getAuthUser } from '@/lib/auth';

export async function DELETE(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const user = await getAuthUser(req);
  if (!user || user.role !== 'ADMIN') {
    return NextResponse.json({ message: 'Forbidden' }, { status: 403 });
  }

  const { id } = await params;

  try {
    const deleted = await prisma.department.delete({
      where: { id },
    });
    return NextResponse.json(deleted);
  } catch (error: any) {
    return NextResponse.json({ message: error.message || 'Failed to delete department' }, { status: 500 });
  }
}
