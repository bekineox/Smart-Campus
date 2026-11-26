import { NextResponse } from 'next/server';
import { getAuthUser } from '@/lib/auth';
import { getAuditLogClient } from '@/lib/audit';

export async function GET(req: Request) {
  const user = await getAuthUser(req);
  if (!user || user.role !== 'ADMIN') {
    return NextResponse.json({ message: 'Forbidden' }, { status: 403 });
  }

  const { searchParams } = new URL(req.url);
  const parsedTake = parseInt(searchParams.get('take') || '50', 10);
  const take = Math.min(Math.max(Number.isNaN(parsedTake) ? 50 : parsedTake, 1), 100);
  const action = searchParams.get('action')?.trim();

  const logs = await getAuditLogClient().findMany({
    where: action ? { action } : undefined,
    orderBy: { createdAt: 'desc' },
    take,
    include: {
      actor: { select: { id: true, name: true, email: true, role: true } },
    },
  });

  return NextResponse.json(logs);
}
