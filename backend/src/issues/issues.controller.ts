import {
  Controller,
  Get,
  Post,
  Body,
  Patch,
  Param,
  Delete,
  UseGuards,
  Request,
} from '@nestjs/common';
import { IssuesService } from './issues.service';
import type { CreateIssueDto, UpdateIssueDto } from '@smart-campus/shared';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { RolesGuard } from '../auth/roles.guard';
import { Roles } from '../auth/roles.decorator';
import { Role } from '@prisma/client';
import { ApiBearerAuth, ApiTags, ApiOperation, ApiResponse } from '@nestjs/swagger';

@ApiTags('issues')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('api/issues')
export class IssuesController {
  constructor(private readonly issuesService: IssuesService) {}

  @Post()
  @Roles(Role.STUDENT, Role.STAFF)
  @ApiOperation({ summary: 'Create a new issue' })
  @ApiResponse({ status: 201, description: 'The issue has been successfully created.' })
  create(@Body() createIssueDto: CreateIssueDto, @Request() req: any) {
    return this.issuesService.create(createIssueDto, req.user.id);
  }

  @Get()
  @ApiOperation({ summary: 'Get all issues' })
  @ApiResponse({ status: 200, description: 'Return all issues.' })
  findAll() {
    return this.issuesService.findAll();
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get an issue by id' })
  @ApiResponse({ status: 200, description: 'Return the specific issue.' })
  @ApiResponse({ status: 404, description: 'Issue not found.' })
  findOne(@Param('id') id: string) {
    return this.issuesService.findOne(id);
  }

  @Patch(':id')
  @Roles(Role.ADMIN, Role.STAFF)
  @ApiOperation({ summary: 'Update an issue' })
  @ApiResponse({ status: 200, description: 'The issue has been successfully updated.' })
  @ApiResponse({ status: 404, description: 'Issue not found.' })
  update(@Param('id') id: string, @Body() updateIssueDto: UpdateIssueDto) {
    return this.issuesService.update(id, updateIssueDto);
  }

  @Delete(':id')
  @Roles(Role.ADMIN)
  @ApiOperation({ summary: 'Delete an issue' })
  @ApiResponse({ status: 200, description: 'The issue has been successfully deleted.' })
  @ApiResponse({ status: 404, description: 'Issue not found.' })
  remove(@Param('id') id: string) {
    return this.issuesService.remove(id);
  }
}
