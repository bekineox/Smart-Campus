import {
  Body,
  Controller,
  Delete,
  ForbiddenException,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Patch,
  Post,
  Query,
  Req,
} from '@nestjs/common';
import type { Request } from 'express';
import {
  CreateCampusAdvisorySchema,
  hasPermission,
  UpdateCampusAdvisorySchema,
  type AuthenticatedUser,
  type CreateCampusAdvisoryDto,
  type UpdateCampusAdvisoryDto,
} from '@smart-campus/shared';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { RequirePermissions } from '../../common/decorators/permissions.decorator';
import { Public } from '../../common/decorators/public.decorator';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { ZodValidationPipe } from '../../common/pipes/zod-validation.pipe';
import { AdvisoriesService } from './advisories.service';

@Controller('advisories')
export class AdvisoriesController {
  constructor(
    private readonly advisoriesService: AdvisoriesService,
    private readonly jwtAuthGuard: JwtAuthGuard,
  ) {}

  @Public()
  @Get()
  async findAll(
    @Req() req: Request,
    @Query('scope') scope = 'active',
    @Query('limit') limit?: string,
    @Query('page') page?: string,
  ) {
    const user = await this.jwtAuthGuard.resolveUserFromRequest(req).catch(() => null);
    if (scope === 'all') {
      if (!user || !hasPermission(user.role, 'announcements:manage')) {
        throw new ForbiddenException('Forbidden');
      }
      return this.advisoriesService.listAll(limit, page);
    }

    return this.advisoriesService.listActiveVisible(user);
  }

  @RequirePermissions('announcements:manage')
  @Post()
  @HttpCode(HttpStatus.CREATED)
  create(
    @CurrentUser() user: AuthenticatedUser,
    @Body(new ZodValidationPipe(CreateCampusAdvisorySchema)) body: CreateCampusAdvisoryDto,
    @Req() req: Request,
  ) {
    return this.advisoriesService.create(user, body, req);
  }

  @RequirePermissions('announcements:manage')
  @Patch(':id')
  update(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id') id: string,
    @Body(new ZodValidationPipe(UpdateCampusAdvisorySchema)) body: UpdateCampusAdvisoryDto,
    @Req() req: Request,
  ) {
    return this.advisoriesService.update(user, id, body, req);
  }

  @RequirePermissions('announcements:manage')
  @Delete(':id')
  remove(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id') id: string,
    @Req() req: Request,
  ) {
    return this.advisoriesService.remove(user, id, req);
  }
}
