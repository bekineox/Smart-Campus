import {
  Controller,
  ForbiddenException,
  Get,
  Header,
  Post,
  Req,
  UnauthorizedException,
} from '@nestjs/common';
import { createHash, timingSafeEqual } from 'node:crypto';
import type { Request } from 'express';
import type { AuthenticatedUser } from '@smart-campus/shared';
import { Public } from '../../common/decorators/public.decorator';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { MaintenanceService } from './maintenance.service';

@Controller('cron/maintenance')
export class MaintenanceController {
  constructor(
    private readonly maintenanceService: MaintenanceService,
    private readonly jwtAuthGuard: JwtAuthGuard,
  ) {}

  private hasValidCronSecret(req: Request): boolean {
    const cronSecret = process.env.CRON_SECRET?.trim();
    if (!cronSecret) {
      return false;
    }

    const authHeader = req.headers.authorization?.trim();
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return false;
    }

    const provided = authHeader.slice(7).trim();
    if (!provided) {
      return false;
    }

    const expectedDigest = createHash('sha256').update(cronSecret, 'utf8').digest();
    const providedDigest = createHash('sha256').update(provided, 'utf8').digest();
    return timingSafeEqual(expectedDigest, providedDigest);
  }

  private async authorizePostRun(req: Request): Promise<AuthenticatedUser> {
    if (this.hasValidCronSecret(req)) {
      return this.maintenanceService.resolveSystemAdminActor();
    }

    const user = await this.jwtAuthGuard.resolveUserFromRequest(req);
    if (!user) {
      throw new UnauthorizedException('Unauthorized');
    }
    if (user.role !== 'ADMIN') {
      throw new ForbiddenException('Only administrators can trigger maintenance sweeps.');
    }
    return user;
  }

  @Public()
  @Get()
  @Header('Cache-Control', 'no-store')
  async runViaGet(@Req() req: Request) {
    // GET only accepts CRON_SECRET Bearer auth to prevent SameSite=Lax GET-CSRF via admin cookies.
    if (!this.hasValidCronSecret(req)) {
      throw new UnauthorizedException('Unauthorized');
    }
    const actor = await this.maintenanceService.resolveSystemAdminActor();
    return this.maintenanceService.runSweep(actor, req);
  }

  @Public()
  @Post()
  @Header('Cache-Control', 'no-store')
  async runViaPost(@Req() req: Request) {
    const actor = await this.authorizePostRun(req);
    return this.maintenanceService.runSweep(actor, req);
  }
}
