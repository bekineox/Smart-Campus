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
  AdminCreateUserSchema,
  type AdminCreateUserDto,
  type AuthenticatedUser,
} from '@smart-campus/shared';
import { z } from 'zod';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { RequirePermissions } from '../../common/decorators/permissions.decorator';
import { ZodValidationPipe } from '../../common/pipes/zod-validation.pipe';
import {
  CreateDepartmentSchema,
  UpdateDepartmentSchema,
  UpdateStaffDispatchProfileSchema,
  UpdateUserScopeSchema,
  UsersService,
} from './users.service';

@Controller('users')
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  @Get()
  @RequirePermissions('users:manage')
  list(
    @Query('page') page?: string,
    @Query('limit') limit?: string,
    @Query('role') role?: string,
    @Query('status') status?: string,
    @Query('search') search?: string,
  ) {
    return this.usersService.listUsers({ page, limit, role, status, search });
  }

  @Post()
  @RequirePermissions('users:manage')
  @HttpCode(HttpStatus.CREATED)
  create(
    @CurrentUser() actor: AuthenticatedUser,
    @Body(new ZodValidationPipe(AdminCreateUserSchema)) body: AdminCreateUserDto,
    @Req() req: Request,
  ) {
    return this.usersService.createUser(actor, body, req);
  }

  @Get('admin/stats')
  @RequirePermissions('manage', 'analytics:view')
  getAdminStats(@CurrentUser() user: AuthenticatedUser) {
    if (user.role !== 'ADMIN') {
      throw new ForbiddenException('Forbidden');
    }
    return this.usersService.getPlatformStats();
  }

  @Get('department-staff')
  @RequirePermissions('team:manage')
  listDepartmentStaff(
    @CurrentUser() user: AuthenticatedUser,
    @Query('departmentId') departmentId?: string,
    @Query('includeManagers') includeManagers?: string,
  ) {
    return this.usersService.listDepartmentStaff(user, { departmentId, includeManagers });
  }

  @Patch('department-staff/:id')
  @RequirePermissions('team:manage')
  updateDepartmentStaff(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id') id: string,
    @Body(new ZodValidationPipe(UpdateStaffDispatchProfileSchema))
    body: z.infer<typeof UpdateStaffDispatchProfileSchema>,
    @Req() req: Request,
  ) {
    return this.usersService.updateDepartmentStaffDispatch(user, id, body, req);
  }

  @Post('departments')
  @RequirePermissions('departments:manage')
  @HttpCode(HttpStatus.CREATED)
  createDepartment(
    @CurrentUser() user: AuthenticatedUser,
    @Body(new ZodValidationPipe(CreateDepartmentSchema))
    body: z.infer<typeof CreateDepartmentSchema>,
    @Req() req: Request,
  ) {
    if (user.role !== 'ADMIN') {
      throw new ForbiddenException('Forbidden');
    }
    return this.usersService.createDepartment(user, body, req);
  }

  @Get('departments/:id')
  @RequirePermissions('departments:manage')
  getDepartmentWorkload(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id') id: string,
  ) {
    if (user.role !== 'ADMIN') {
      throw new ForbiddenException('Forbidden');
    }
    return this.usersService.getDepartmentWorkload(id);
  }

  @Patch('departments/:id')
  @RequirePermissions('departments:manage')
  updateDepartment(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id') id: string,
    @Body(new ZodValidationPipe(UpdateDepartmentSchema))
    body: z.infer<typeof UpdateDepartmentSchema>,
    @Req() req: Request,
  ) {
    if (user.role !== 'ADMIN') {
      throw new ForbiddenException('Forbidden');
    }
    return this.usersService.updateDepartment(user, id, body, req);
  }

  @Delete('departments/:id')
  @RequirePermissions('departments:manage')
  deleteDepartment(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id') id: string,
    @Req() req: Request,
  ) {
    if (user.role !== 'ADMIN') {
      throw new ForbiddenException('Forbidden');
    }
    return this.usersService.deleteDepartment(user, id, req);
  }

  @Patch(':id')
  @RequirePermissions('users:manage')
  update(
    @CurrentUser() actor: AuthenticatedUser,
    @Param('id') id: string,
    @Body(new ZodValidationPipe(UpdateUserScopeSchema))
    body: z.infer<typeof UpdateUserScopeSchema>,
    @Req() req: Request,
  ) {
    return this.usersService.updateUser(actor, id, body, req);
  }

  @Delete(':id')
  @RequirePermissions('users:manage')
  remove(
    @CurrentUser() actor: AuthenticatedUser,
    @Param('id') id: string,
    @Req() req: Request,
  ) {
    return this.usersService.deleteUser(actor, id, req);
  }

  @Post(':id/revoke-sessions')
  @RequirePermissions('users:manage')
  @HttpCode(HttpStatus.OK)
  revokeSessions(
    @CurrentUser() actor: AuthenticatedUser,
    @Param('id') id: string,
    @Req() req: Request,
  ) {
    if (actor.role !== 'ADMIN') {
      throw new ForbiddenException('Forbidden');
    }
    return this.usersService.revokeSessions(actor, id, req);
  }
}
