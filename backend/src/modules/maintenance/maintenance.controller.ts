import { Controller, Get, Post, Req, UnauthorizedException } from '@nestjs/common';
import type { Request } from 'express';
import jwt from 'jsonwebtoken';
import {
  ACCESS_TOKEN_COOKIE,
  COOKIE_AUTH_TOKEN_MARKER,
  type AuthenticatedUser,
  type JwtPayload,
} from '@smart-campus/shared';
import { Public } from '../../common/decorators/public.decorator';
import { PrismaService } from '../../prisma/prisma.service';
import { MaintenanceService } from './maintenance.service';

@Controller('cron/maintenance')
export class MaintenanceController {
  constructor(
    private readonly maintenanceService: MaintenanceService,
    private readonly prisma: PrismaService,
  ) {}

  private async authorizeMaintenanceRun(req: Request): Promise<AuthenticatedUser> {
    const cronSecret = process.env.CRON_SECRET?.trim();
    const authHeader = req.headers.authorization?.trim();

    if (cronSecret && authHeader === `Bearer ${cronSecret}`) {
      return this.maintenanceService.resolveSystemAdminActor();
    }

    const bearer = authHeader?.startsWith('Bearer ') ? authHeader.slice(7) : null;
    const cookieToken =
      typeof req.cookies?.[ACCESS_TOKEN_COOKIE] === 'string'
        ? req.cookies[ACCESS_TOKEN_COOKIE]
        : null;
    const secret = process.env.JWT_SECRET;

    if (secret) {
      for (const token of [bearer, cookieToken]) {
        if (
          !token ||
          token === COOKIE_AUTH_TOKEN_MARKER ||
          token === 'null' ||
          token === 'undefined'
        ) {
          continue;
        }
        try {
          const payload = jwt.verify(token, secret) as JwtPayload;
          const user = await this.prisma.user.findUnique({
            where: { id: payload.sub },
            select: {
              id: true,
              email: true,
              name: true,
              role: true,
              departmentId: true,
              isManager: true,
              isActive: true,
              tokenVersion: true,
            },
          });
          if (
            user &&
            user.isActive !== false &&
            user.tokenVersion === (payload.tokenVersion ?? 0) &&
            user.role === 'ADMIN'
          ) {
            return user;
          }
        } catch {
          // continue
        }
      }
    }

    throw new UnauthorizedException('Unauthorized');
  }

  @Public()
  @Get()
  async runViaGet(@Req() req: Request) {
    const actor = await this.authorizeMaintenanceRun(req);
    return this.maintenanceService.runSweep(actor, req);
  }

  @Public()
  @Post()
  async runViaPost(@Req() req: Request) {
    const actor = await this.authorizeMaintenanceRun(req);
    return this.maintenanceService.runSweep(actor, req);
  }
}
