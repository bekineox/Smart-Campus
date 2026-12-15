import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { createAuditLog } from '@/lib/audit';
import { parseJsonBody } from '@/lib/auth-service';
import { requireUnionCmsEditor } from '@/features/union-cms/auth';
import { InboxReviewUpdateSchema } from '@/features/union-cms/schemas';

export async function GET(req: Request) {
  const auth = await requireUnionCmsEditor(req);
  if (!auth.ok) return auth.response;

  const [clubProposals, endorsementRequests, activityRegistrations] = await Promise.all([
    prisma.unionClubProposal.findMany({
      orderBy: [{ createdAt: 'desc' }],
      take: 100,
    }),
    prisma.unionEndorsementRequest.findMany({
      orderBy: [{ createdAt: 'desc' }],
      include: { opportunity: { select: { title: true, slug: true } } },
      take: 100,
    }),
    prisma.unionActivityRegistration.findMany({
      orderBy: [{ createdAt: 'desc' }],
      include: { activity: { select: { title: true, slug: true, dateLabel: true } } },
      take: 100,
    }),
  ]);

  return NextResponse.json({
    clubProposals,
    endorsementRequests,
    activityRegistrations,
  });
}

export async function PATCH(req: Request) {
  const auth = await requireUnionCmsEditor(req);
  if (!auth.ok) return auth.response;

  const rawBody = await parseJsonBody(req);
  const parsed = InboxReviewUpdateSchema.safeParse(rawBody);
  if (!parsed.success) {
    return NextResponse.json(
      { message: 'Validation failed', errors: parsed.error.errors },
      { status: 400 }
    );
  }

  const { inboxType, id, status, reviewNotes } = parsed.data;

  if (inboxType === 'club-proposal') {
    const updated = await prisma.unionClubProposal.update({
      where: { id },
      data: {
        reviewStatus: status,
        ...(reviewNotes !== undefined ? { reviewNotes } : {}),
      },
    });
    await createAuditLog({
      req,
      actor: auth.user,
      action: 'union.cms.proposal.review',
      targetType: 'UnionClubProposal',
      targetId: id,
      metadata: { status },
    });
    return NextResponse.json({ item: updated });
  }

  if (inboxType === 'endorsement-request') {
    const updated = await prisma.unionEndorsementRequest.update({
      where: { id },
      data: {
        status,
        ...(reviewNotes !== undefined ? { notes: reviewNotes } : {}),
      },
    });
    await createAuditLog({
      req,
      actor: auth.user,
      action: 'union.cms.endorsement.review',
      targetType: 'UnionEndorsementRequest',
      targetId: id,
      metadata: { status },
    });
    return NextResponse.json({ item: updated });
  }

  const updated = await prisma.unionActivityRegistration.update({
    where: { id },
    data: { status },
  });
  await createAuditLog({
    req,
    actor: auth.user,
    action: 'union.cms.registration.review',
    targetType: 'UnionActivityRegistration',
    targetId: id,
    metadata: { status },
  });
  return NextResponse.json({ item: updated });
}
