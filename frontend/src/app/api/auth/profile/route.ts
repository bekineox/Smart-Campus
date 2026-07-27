import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getAuthUser } from '@/lib/auth';
import type { Prisma } from '@prisma/client';

export async function GET(req: Request) {
  const user = await getAuthUser(req);
  if (!user) {
    return NextResponse.json({ message: 'Unauthorized' }, { status: 401 });
  }
  return NextResponse.json(user);
}

export async function PATCH(req: Request) {
  const user = await getAuthUser(req);
  if (!user) {
    return NextResponse.json({ message: 'Unauthorized' }, { status: 401 });
  }

  try {
    const body = await req.json();
    const updateData: Prisma.UserUpdateInput = {};

    if (body.name !== undefined) updateData.name = body.name;
    if (body.departmentId !== undefined) {
      if (body.departmentId === null || body.departmentId === '') {
        updateData.department = { disconnect: true };
      } else {
        updateData.department = { connect: { id: body.departmentId } };
      }
    }

    const updatedUser = await prisma.user.update({
      where: { id: user.id },
      data: updateData,
      include: { department: true },
    });

    const { password: _pw, ...result } = updatedUser;
    void _pw;
    return NextResponse.json(result);
  } catch (error: any) {
    return NextResponse.json({ message: error.message || 'Failed to update profile' }, { status: 500 });
  }
}
