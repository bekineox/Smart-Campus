import {
  Controller,
  Get,
  Patch,
  Post,
  Delete,
  Param,
  Body,
  UseGuards,
  Request,
} from '@nestjs/common';
import { UsersService } from './users.service';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { RolesGuard } from '../auth/roles.guard';
import { Roles } from '../auth/roles.decorator';
import { Role } from '@prisma/client';
import { ApiBearerAuth, ApiTags, ApiOperation } from '@nestjs/swagger';

@ApiTags('users')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(Role.ADMIN)
@Controller('api/users')
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  @Get('department-staff')
  @Roles(Role.STAFF)
  @ApiOperation({
    summary: "Get staff members of the current user's department",
  })
  findDeptStaff(@Request() req: any) {
    if (!req.user.departmentId) {
      return [];
    }
    return this.usersService.findDepartmentStaff(req.user.departmentId);
  }

  @Get('admin/stats')
  @ApiOperation({
    summary: 'Get overall platform statistics for admin dashboard',
  })
  getAdminStats() {
    return this.usersService.getAdminStats();
  }

  @Get()
  @ApiOperation({ summary: 'Get all users' })
  findAll() {
    return this.usersService.findAllUsers();
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Update user role/department' })
  update(
    @Param('id') id: string,
    @Body()
    body: { role?: Role; departmentId?: string | null; isManager?: boolean },
  ) {
    const updateData: any = {};
    if (body.role !== undefined) updateData.role = body.role;
    if (body.isManager !== undefined) updateData.isManager = body.isManager;
    if (body.departmentId !== undefined) {
      if (body.departmentId === null) {
        updateData.department = { disconnect: true };
      } else {
        updateData.department = { connect: { id: body.departmentId } };
      }
    }

    return this.usersService.updateUser({
      where: { id },
      data: updateData,
    });
  }

  @Post('departments')
  @ApiOperation({ summary: 'Create a new department' })
  createDepartment(@Body() body: { name: string }) {
    return this.usersService.createDepartment(body.name);
  }

  @Delete('departments/:id')
  @ApiOperation({ summary: 'Delete a department' })
  deleteDepartment(@Param('id') id: string) {
    return this.usersService.deleteDepartment(id);
  }
}
