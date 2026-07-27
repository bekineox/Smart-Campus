import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getAuthUser } from '@/lib/auth';

export async function POST(req: Request) {
  const user = await getAuthUser(req);
  if (!user) {
    return NextResponse.json({ message: 'Unauthorized' }, { status: 401 });
  }

  const userData = await prisma.user.findUnique({ where: { id: user.id } });
  if (!userData) {
    return NextResponse.json({ message: 'User not found' }, { status: 404 });
  }

  const updated = await prisma.user.update({
    where: { id: user.id },
    data: { twoFactorEnabled: !userData.twoFactorEnabled },
  });

  return NextResponse.json({ twoFactorEnabled: updated.twoFactorEnabled });
}
