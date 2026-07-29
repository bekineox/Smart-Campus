import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getAuthUser } from '@/lib/auth';
import { createAuditLog } from '@/lib/audit';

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
    const department = await prisma.department.findUnique({
      where: { id },
      include: {
        _count: {
          select: { staff: true, issues: true },
        },
      },
    });

    if (!department) {
      return NextResponse.json({ message: `Department with ID ${id} not found` }, { status: 404 });
    }

    if (department._count.staff > 0 || department._count.issues > 0) {
      return NextResponse.json(
        { message: 'Cannot delete a department that still has staff or issue history.' },
        { status: 400 }
      );
    }

    const deleted = await prisma.department.delete({
      where: { id },
    });

    await createAuditLog({
      req,
      actor: user,
      action: 'admin.department.delete',
      targetType: 'Department',
      targetId: id,
      metadata: { name: department.name, isOperational: department.isOperational },
    });

    return NextResponse.json(deleted);
  } catch (error) {
    return NextResponse.json(
      { message: error instanceof Error ? error.message : 'Failed to delete department' },
      { status: 500 }
    );
  }
}
