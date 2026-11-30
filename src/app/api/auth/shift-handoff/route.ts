import { NextResponse } from 'next/server';
import { ZodError } from 'zod';
import { prisma } from '@/lib/prisma';
import { getAuthUser, getClientIp } from '@/lib/auth';
import { ShiftHandoffSchema, type StaffAvailability } from '@/shared';
import {
  createNotification,
  notifyDepartmentManagers,
} from '@/features/notifications/services/notification.service';

export async function GET(req: Request) {
  const user = await getAuthUser(req);
  if (!user) {
    return NextResponse.json({ message: 'Unauthorized' }, { status: 401 });
  }
  if (user.role !== 'STAFF') {
    return NextResponse.json(
      { message: 'Only department staff can access shift handoff.' },
      { status: 403 }
    );
  }

  const [openTicketsRaw, teammatesRaw] = await Promise.all([
    prisma.issue.findMany({
      where: {
        status: { in: ['ASSIGNED', 'IN_PROGRESS'] },
        OR: [
          { assignedStaffId: user.id },
          { helpers: { some: { userId: user.id } } },
        ],
      },
      select: {
        id: true,
        title: true,
        category: true,
        status: true,
        priority: true,
        location: true,
        assignedStaffId: true,
        createdAt: true,
        updatedAt: true,
      },
      orderBy: [{ priority: 'desc' }, { createdAt: 'asc' }],
    }),
    user.departmentId
      ? prisma.user.findMany({
          where: {
            role: 'STAFF',
            departmentId: user.departmentId,
            isActive: true,
            id: { not: user.id },
          },
          select: {
            id: true,
            name: true,
            availability: true,
            specialty: true,
            isManager: true,
            assignedIssues: {
              where: { status: { notIn: ['RESOLVED', 'REJECTED'] } },
              select: { id: true },
            },
            helpingIssues: {
              where: {
                issue: {
                  status: { notIn: ['RESOLVED', 'REJECTED'] },
                },
              },
              select: { id: true },
            },
          },
          orderBy: { name: 'asc' },
        })
      : Promise.resolve([]),
  ]);

  const openTickets = openTicketsRaw.map(({ assignedStaffId, ...ticket }) => ({
    ...ticket,
    assignmentRole: (assignedStaffId === user.id || assignedStaffId === undefined ? 'LEAD' : 'HELPER') as
      | 'LEAD'
      | 'HELPER',
  }));

  const teammates = teammatesRaw
    .map((member) => ({
      id: member.id,
      name: member.name,
      availability: (member.availability ?? 'AVAILABLE') as StaffAvailability,
      specialty: member.specialty,
      isManager: Boolean(member.isManager),
      activeCount: member.assignedIssues.length + (member.helpingIssues?.length ?? 0),
    }))
    .sort((a, b) => {
      const rank = (av: StaffAvailability) =>
        av === 'AVAILABLE' ? 0 : av === 'ON_SITE' ? 1 : 2;
      const diff = rank(a.availability) - rank(b.availability);
      if (diff !== 0) return diff;
      if (a.isManager !== b.isManager) return a.isManager ? 1 : -1;
      if (a.activeCount !== b.activeCount) return a.activeCount - b.activeCount;
      return a.name.localeCompare(b.name);
    });

  return NextResponse.json({
    openTickets,
    teammates,
  });
}

export async function POST(req: Request) {
  const user = await getAuthUser(req);
  if (!user) {
    return NextResponse.json({ message: 'Unauthorized' }, { status: 401 });
  }
  if (user.role !== 'STAFF') {
    return NextResponse.json(
      { message: 'Only department staff can perform shift handoff.' },
      { status: 403 }
    );
  }

  try {
    const rawBody = await req.json();
    const validated = ShiftHandoffSchema.parse(rawBody);
    const cleanNote = validated.handoffNote?.trim() || null;

    const openTickets = await prisma.issue.findMany({
      where: {
        status: { in: ['ASSIGNED', 'IN_PROGRESS'] },
        OR: [
          { assignedStaffId: user.id },
          { helpers: { some: { userId: user.id } } },
        ],
        ...(validated.issueIds && validated.issueIds.length > 0
          ? { id: { in: validated.issueIds } }
          : {}),
      },
      select: {
        id: true,
        title: true,
        status: true,
        assignedDepartmentId: true,
        assignedStaffId: true,
        helpers: {
          where: { userId: user.id },
          select: { userId: true },
        },
      },
    });

    let targetTeammate: {
      id: string;
      name: string;
      departmentId: string | null;
      isActive: boolean;
      role: string;
    } | null = null;

    if (validated.action === 'TRANSFER') {
      if (validated.targetStaffId === user.id) {
        return NextResponse.json(
          { message: 'Choose a different teammate to transfer tickets to.' },
          { status: 400 }
        );
      }

      targetTeammate = await prisma.user.findUnique({
        where: { id: validated.targetStaffId! },
        select: {
          id: true,
          name: true,
          departmentId: true,
          isActive: true,
          role: true,
        },
      });

      if (
        !targetTeammate ||
        !targetTeammate.isActive ||
        targetTeammate.role !== 'STAFF' ||
        !user.departmentId ||
        targetTeammate.departmentId !== user.departmentId
      ) {
        return NextResponse.json(
          { message: 'Target teammate must be an active member of your department.' },
          { status: 400 }
        );
      }
    }

    const isHelperTicket = (ticket: (typeof openTickets)[number]) =>
      ticket.assignedStaffId !== user.id && Boolean(ticket.helpers?.some((h) => h.userId === user.id));

    const leadTickets = openTickets.filter((ticket) => !isHelperTicket(ticket));
    const helperTickets = openTickets.filter((ticket) => isHelperTicket(ticket));
    const leadTicketIds = leadTickets.map((t) => t.id);
    const helperTicketIds = helperTickets.map((t) => t.id);
    const ticketIds = openTickets.map((t) => t.id);

    const updatedUser = await prisma.$transaction(async (tx) => {
      const staff = await tx.user.update({
        where: { id: user.id },
        data: { availability: 'OFF_DUTY' },
        select: {
          id: true,
          email: true,
          name: true,
          role: true,
          departmentId: true,
          isManager: true,
          availability: true,
          specialty: true,
          department: true,
        },
      });

      if (ticketIds.length > 0) {
        if (validated.action === 'RELEASE') {
          if (leadTicketIds.length > 0) {
            await tx.issue.updateMany({
              where: { id: { in: leadTicketIds } },
              data: {
                assignedStaffId: null,
                status: 'ASSIGNED',
              },
            });
          }
          if (helperTicketIds.length > 0) {
            await tx.issueHelper.deleteMany({
              where: {
                issueId: { in: helperTicketIds },
                userId: user.id,
              },
            });
          }
        } else if (validated.action === 'TRANSFER' && targetTeammate) {
          if (leadTicketIds.length > 0) {
            await tx.issue.updateMany({
              where: { id: { in: leadTicketIds } },
              data: {
                assignedStaffId: targetTeammate.id,
                status: 'ASSIGNED',
              },
            });

            await tx.issueHelper.deleteMany({
              where: {
                issueId: { in: leadTicketIds },
                userId: targetTeammate.id,
              },
            });
          }

          if (helperTicketIds.length > 0) {
            await tx.issueHelper.deleteMany({
              where: {
                issueId: { in: helperTicketIds },
                userId: user.id,
              },
            });

            const helperTransferRows = helperTickets
              .filter((ticket) => ticket.assignedStaffId !== targetTeammate!.id)
              .map((ticket) => ({
                issueId: ticket.id,
                userId: targetTeammate!.id,
              }));

            if (helperTransferRows.length > 0) {
              await tx.issueHelper.createMany({
                data: helperTransferRows,
                skipDuplicates: true,
              });
            }
          }
        }

        if (cleanNote) {
          await tx.comment.createMany({
            data: openTickets.map((ticket) => {
              const helperRole = isHelperTicket(ticket);
              const actionSummary =
                validated.action === 'TRANSFER' && targetTeammate
                  ? helperRole
                    ? `Transferred assisting crew role to ${targetTeammate.name}`
                    : `Transferred to ${targetTeammate.name}`
                  : validated.action === 'RELEASE'
                    ? helperRole
                      ? 'Stepped off assisting crew'
                      : 'Released back to department queue'
                    : 'Clocked off duty (kept assigned)';

              return {
                issueId: ticket.id,
                authorId: user.id,
                isInternal: true,
                content: `[Shift Handoff — ${actionSummary}] ${cleanNote}`,
              };
            }),
          });
        }
      }

      await tx.auditLog.create({
        data: {
          actorId: user.id,
          action: 'staff.shift.handoff',
          targetType: 'User',
          targetId: user.id,
          metadata: JSON.parse(
            JSON.stringify({
              handoffAction: validated.action,
              targetStaffId: targetTeammate?.id ?? null,
              targetStaffName: targetTeammate?.name ?? null,
              ticketIds,
              ticketCount: ticketIds.length,
              handoffNote: cleanNote,
            })
          ),
          ipAddress: getClientIp(req),
          userAgent: req.headers.get('user-agent'),
        },
      });

      return staff;
    });

    // Dispatch notifications (non-fatal)
    if (ticketIds.length > 0) {
      const notePreview = cleanNote ? ` Note: "${cleanNote}"` : '';

      if (validated.action === 'TRANSFER' && targetTeammate) {
        await Promise.all(
          openTickets.map((ticket) => {
            const helperRole = isHelperTicket(ticket);
            const message = helperRole
              ? ticket.assignedStaffId === targetTeammate!.id
                ? `Shift handoff from ${user.name || 'Teammate'}: stepped off assisting crew on "${ticket.title}".${notePreview}`
                : `Shift handoff from ${user.name || 'Teammate'}: assisting crew role on "${ticket.title}" transferred to you.${notePreview}`
              : `Shift handoff from ${user.name || 'Teammate'}: "${ticket.title}" transferred to you.${notePreview}`;

            return createNotification(
              targetTeammate!.id,
              message,
              ticket.id
            ).catch((err) => console.warn('Transfer notification skipped:', err));
          })
        );
      } else if (user.departmentId) {
        const verb =
          validated.action === 'RELEASE'
            ? `released ${ticketIds.length} open ticket(s) back to the department queue`
            : `clocked off duty while holding ${ticketIds.length} open ticket(s)`;
        await notifyDepartmentManagers(
          user.departmentId,
          `Shift Handoff: ${user.name || 'Technician'} ${verb}.${notePreview}`,
          openTickets[0]?.id
        ).catch((err) => console.warn('Manager handoff notification skipped:', err));
      }
    }

    return NextResponse.json({
      user: updatedUser,
      handedOffCount: ticketIds.length,
      action: validated.action,
      targetStaffName: targetTeammate?.name ?? null,
    });
  } catch (error) {
    if (error instanceof ZodError) {
      return NextResponse.json(
        { message: 'Validation failed', errors: error.errors },
        { status: 400 }
      );
    }
    console.error('Shift handoff error:', error);
    return NextResponse.json(
      { message: 'Failed to complete shift handoff' },
      { status: 500 }
    );
  }
}
