import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getAuthUser } from '@/lib/auth';
import { createAuditLog } from '@/lib/audit';

export async function POST(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const actor = await getAuthUser(req);
  if (!actor || actor.role !== 'ADMIN') {
    return NextResponse.json({ message: 'Forbidden' }, { status: 403 });
  }

  const { id } = await params;

  try {
    const target = await prisma.user.findUnique({
      where: { id },
      select: { id: true, name: true, email: true, tokenVersion: true },
    });

    if (!target) {
      return NextResponse.json({ message: `User with ID ${id} not found` }, { status: 404 });
    }

    const result = await prisma.$transaction(async (tx) => {
      const revoked = await tx.refreshToken.updateMany({
        where: { userId: id, revokedAt: null },
        data: { revokedAt: new Date() },
      });

      const updatedUser = await tx.user.update({
        where: { id },
        data: { tokenVersion: { increment: 1 } },
        select: { tokenVersion: true },
      });

      return {
        revokedSessions: revoked.count,
        tokenVersion: updatedUser.tokenVersion,
      };
    });

    await createAuditLog({
      req,
      actor,
      action: 'admin.user.revoke_sessions',
      targetType: 'User',
      targetId: id,
      metadata: {
        name: target.name,
        email: target.email,
        after: {
          revokedSessions: result.revokedSessions,
          tokenVersion: result.tokenVersion,
        },
      },
    });

    return NextResponse.json(result);
  } catch (error) {
    console.error('Failed to revoke user sessions:', error);
    return NextResponse.json(
      { message: 'Failed to revoke user sessions' },
      { status: 500 }
    );
  }
}
