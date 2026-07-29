import { NextResponse } from 'next/server';
import { getAuthUser } from '@/lib/auth';
import { getAuditLogClient } from '@/lib/audit';

export async function GET(req: Request) {
  const user = await getAuthUser(req);
  if (!user || user.role !== 'ADMIN') {
    return NextResponse.json({ message: 'Forbidden' }, { status: 403 });
  }

  const { searchParams } = new URL(req.url);
  const takeParam = Number(searchParams.get('take') ?? '50');
  const take = Number.isFinite(takeParam) ? Math.min(Math.max(takeParam, 1), 100) : 50;

  const logs = await getAuditLogClient().findMany({
    orderBy: { createdAt: 'desc' },
    take,
    include: {
      actor: { select: { id: true, name: true, email: true, role: true } },
    },
  });

  return NextResponse.json(logs);
}
