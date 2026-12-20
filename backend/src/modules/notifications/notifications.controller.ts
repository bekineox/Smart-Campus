import {
  Body,
  Controller,
  Delete,
  ForbiddenException,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Post,
  Query,
  Req,
  Res,
} from '@nestjs/common';
import type { Request, Response } from 'express';
import { z } from 'zod';
import type { AuthenticatedUser } from '@smart-campus/shared';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { RequirePermissions } from '../../common/decorators/permissions.decorator';
import { ZodValidationPipe } from '../../common/pipes/zod-validation.pipe';
import { NotificationsService, type NotificationPayload } from './notifications.service';

const MAX_DELIVERED_IDS = 500;

function rememberDeliveredId(set: Set<string>, id: string): void {
  if (set.has(id)) {
    set.delete(id);
  }
  set.add(id);
  while (set.size > MAX_DELIVERED_IDS) {
    const oldest = set.values().next().value;
    if (oldest === undefined) break;
    set.delete(oldest);
  }
}

const AnnouncementSchema = z
  .object({
    message: z.string().trim().min(5, 'Announcement message is too short').max(500),
  })
  .strict();

@Controller('notifications')
export class NotificationsController {
  constructor(private readonly notificationsService: NotificationsService) {}

  @Get()
  list(
    @CurrentUser() user: AuthenticatedUser,
    @Query('since') since?: string,
    @Query('filter') filter?: string,
    @Query('page') page?: string,
    @Query('limit') limit?: string,
    @Query('paginated') paginated?: string,
  ) {
    return this.notificationsService.listForUser(user.id, {
      since,
      filter,
      page,
      limit,
      paginated,
    });
  }

  @Delete()
  removeMany(
    @CurrentUser() user: AuthenticatedUser,
    @Query('readOnly') readOnly?: string,
  ) {
    return this.notificationsService.deleteForUser(user.id, readOnly !== 'false');
  }

  @Post('announcement')
  @RequirePermissions('announcements:manage')
  @HttpCode(HttpStatus.CREATED)
  createAnnouncement(
    @CurrentUser() user: AuthenticatedUser,
    @Body(new ZodValidationPipe(AnnouncementSchema)) body: { message: string },
    @Req() req: Request,
  ) {
    if (user.role !== 'ADMIN') {
      throw new ForbiddenException('Forbidden');
    }
    return this.notificationsService.broadcastAnnouncement(user, body.message, req);
  }

  @Post('read-all')
  @HttpCode(HttpStatus.OK)
  markAllRead(@CurrentUser() user: AuthenticatedUser) {
    return this.notificationsService.markAllRead(user.id);
  }

  @Get('stream')
  async stream(
    @CurrentUser() user: AuthenticatedUser,
    @Query('since') since: string | undefined,
    @Req() req: Request,
    @Res() res: Response,
  ) {
    const lastEventIdHeader = req.headers['last-event-id'];
    const lastEventId = Array.isArray(lastEventIdHeader)
      ? lastEventIdHeader[0]
      : lastEventIdHeader;

    const { cursorDate: initialCursor, cursorId: initialCursorId, hasExplicitCursor } =
      await this.notificationsService.resolveInitialCursor(user.id, since, lastEventId);

    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache, no-transform');
    res.setHeader('Connection', 'keep-alive');
    res.setHeader('X-Accel-Buffering', 'no');
    res.flushHeaders?.();

    let isClosed = false;
    let cursorDate = initialCursor;
    let cursorId = initialCursorId;
    const deliveredIds = new Set<string>();

    const writeChunk = (chunk: string) => {
      if (isClosed || res.writableEnded) return;
      res.write(chunk);
    };

    const sendNotification = (payload: NotificationPayload) => {
      if (payload.userId !== user.id || deliveredIds.has(payload.id)) return;
      rememberDeliveredId(deliveredIds, payload.id);

      const created =
        payload.createdAt instanceof Date ? payload.createdAt : new Date(payload.createdAt);
      if (!Number.isNaN(created.getTime())) {
        if (created > cursorDate) {
          cursorDate = created;
          cursorId = payload.id;
        } else if (
          created.getTime() === cursorDate.getTime() &&
          (!cursorId || payload.id > cursorId)
        ) {
          cursorId = payload.id;
        }
      }
      const createdIso = !Number.isNaN(created.getTime())
        ? created.toISOString()
        : new Date().toISOString();

      writeChunk(`id: ${createdIso}\nevent: notification\ndata: ${JSON.stringify(payload)}\n\n`);
    };

    const syncMissed = async () => {
      if (isClosed || res.writableEnded) return;
      const missed = await this.notificationsService
        .findMissedSince(user.id, cursorDate, cursorId)
        .catch(() => []);
      for (const item of missed) {
        sendNotification(item);
      }
    };

    writeChunk(
      `event: connected\ndata: ${JSON.stringify({ userId: user.id, since: cursorDate.toISOString() })}\n\n`,
    );

    if (hasExplicitCursor) {
      await syncMissed();
    }

    const subscription = this.notificationsService.stream$.subscribe((payload) => {
      sendNotification(payload);
    });
    const broadcastSubscription = this.notificationsService.broadcast$?.subscribe(() => {
      void syncMissed();
    });

    const pingInterval = setInterval(() => {
      writeChunk(': ping\n\n');
    }, 15_000);

    const cleanup = () => {
      if (isClosed) return;
      isClosed = true;
      clearInterval(pingInterval);
      subscription.unsubscribe();
      broadcastSubscription?.unsubscribe();
      req.off('close', cleanup);
      if (!res.writableEnded) {
        res.end();
      }
    };

    req.on('close', cleanup);
  }

  @Post(':id/read')
  @HttpCode(HttpStatus.OK)
  markOneRead(@CurrentUser() user: AuthenticatedUser, @Param('id') id: string) {
    return this.notificationsService.markOneRead(user.id, id);
  }

  @Delete(':id')
  deleteOne(@CurrentUser() user: AuthenticatedUser, @Param('id') id: string) {
    return this.notificationsService.deleteOne(user.id, id);
  }
}
