import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { isDatabaseConnectionError, parseJsonBody } from '@/lib/auth-service';
import { PublicUnionIntakeSchema } from '@/features/union-cms/schemas';

export async function POST(req: Request) {
  const rawBody = await parseJsonBody(req);
  if (!rawBody) {
    return NextResponse.json({ message: 'Invalid JSON request body' }, { status: 400 });
  }

  const parsed = PublicUnionIntakeSchema.safeParse(rawBody);
  if (!parsed.success) {
    return NextResponse.json(
      { message: 'Validation failed', errors: parsed.error.errors },
      { status: 400 }
    );
  }

  const input = parsed.data;

  try {
    if (input.kind === 'club-proposal') {
      const created = await prisma.unionClubProposal.create({
        data: {
          clubName: input.clubName,
          category: input.category,
          proposerName: input.proposerName,
          proposerEmail: input.proposerEmail.toLowerCase(),
          studentIdCode: input.studentIdCode.toUpperCase(),
          missionSummary: input.missionSummary,
        },
      });
      return NextResponse.json({ id: created.id, status: 'PENDING' }, { status: 201 });
    }

    if (input.kind === 'activity-registration') {
      const activity = await prisma.unionActivity.findFirst({
        where: {
          OR: [{ id: input.activitySlugOrId }, { slug: input.activitySlugOrId }],
        },
        select: { id: true, title: true },
      });
      if (!activity) {
        return NextResponse.json(
          { message: 'Activity is not registered in the live schedule yet.' },
          { status: 404 }
        );
      }

      const created = await prisma.unionActivityRegistration.create({
        data: {
          activityId: activity.id,
          studentName: input.studentName,
          studentIdCode: input.studentIdCode.toUpperCase(),
          campus: input.campus,
          email: input.email ? input.email.toLowerCase() : null,
        },
      });
      return NextResponse.json(
        { id: created.id, activityTitle: activity.title, status: 'REGISTERED' },
        { status: 201 }
      );
    }

    const opportunity = await prisma.unionOpportunity.findFirst({
      where: {
        OR: [{ id: input.opportunitySlugOrId }, { slug: input.opportunitySlugOrId }],
      },
      select: { id: true, title: true },
    });
    if (!opportunity) {
      return NextResponse.json(
        { message: 'Opportunity is not listed in the live database yet.' },
        { status: 404 }
      );
    }

    const created = await prisma.unionEndorsementRequest.create({
      data: {
        opportunityId: opportunity.id,
        studentName: input.studentName,
        studentIdCode: input.studentIdCode.toUpperCase(),
        campus: input.campus ?? null,
        notes: input.notes ?? null,
      },
    });
    return NextResponse.json(
      { id: created.id, opportunityTitle: opportunity.title, status: 'PENDING' },
      { status: 201 }
    );
  } catch (error) {
    if (isDatabaseConnectionError(error)) {
      return NextResponse.json(
        { message: 'Union database temporarily unavailable. Please retry shortly.' },
        { status: 503 }
      );
    }
    console.error('Public union intake error:', error);
    return NextResponse.json(
      { message: 'Unable to record submission at this time.' },
      { status: 500 }
    );
  }
}
