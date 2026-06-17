import {
  Controller,
  Get,
  Patch,
  Post,
  Delete,
  Param,
  Body,
  UseGuards,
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

  @Get()
  @ApiOperation({ summary: 'Get all users' })
  findAll() {
    return this.usersService.findAllUsers();
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Update user role/department' })
  update(
    @Param('id') id: string,
    @Body() body: { role?: Role; departmentId?: string | null },
  ) {
    const updateData: any = {};
    if (body.role !== undefined) updateData.role = body.role;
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
