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
  UseInterceptors,
  UploadedFiles,
  UploadedFile,
  Query,
  BadRequestException,
  UsePipes,
  ValidationPipe,
} from '@nestjs/common';
import type { AuthenticatedRequest } from '../common/types/auth.types';
import { IssuesService } from './issues.service';
import {
  CreateIssueDto,
  UpdateIssueDto,
  MarkAffectedDto,
  VerifyIssueDto,
  UpdateStatusDto,
} from './dto';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { RolesGuard } from '../auth/roles.guard';
import { Roles } from '../auth/roles.decorator';
import { Role } from '@prisma/client';
import {
  ApiBearerAuth,
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiQuery,
  ApiConsumes,
  ApiBody,
} from '@nestjs/swagger';
import { FilesInterceptor, FileInterceptor } from '@nestjs/platform-express';

@ApiTags('issues')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('api/issues')
export class IssuesController {
  constructor(private readonly issuesService: IssuesService) {}

  @Post()
  @Roles(Role.STUDENT, Role.STAFF)
  @UseInterceptors(
    FilesInterceptor('images', 10, {
      limits: { fileSize: 5 * 1024 * 1024 },
      fileFilter: (_req, file, cb) => {
        const allowedMimes = ['image/jpeg', 'image/png', 'image/webp'];
        if (allowedMimes.includes(file.mimetype)) {
          cb(null, true);
        } else {
          cb(
            new BadRequestException(
              'Only JPEG, PNG, and WEBP images are allowed',
            ),
            false,
          );
        }
      },
    }),
  )
  @UsePipes(new ValidationPipe())
  @ApiOperation({ summary: 'Create a new issue with optional images' })
  @ApiConsumes('multipart/form-data')
  @ApiBody({
    schema: {
      type: 'object',
      properties: {
        title: { type: 'string', example: 'Broken AC in Library Room 3' },
        description: { type: 'string', example: 'The air conditioner is not working...' },
        category: { type: 'string', enum: ['DORMITORY', 'WATER', 'ELECTRICITY', 'CLASSROOM', 'CAFETERIA', 'ENVIRONMENT', 'SECURITY'] },
        priority: { type: 'string', enum: ['LOW', 'MEDIUM', 'HIGH', 'CRITICAL'] },
        location: { type: 'string', example: 'Dorm A, Block B, Room 203' },
        images: {
          type: 'array',
          items: { type: 'string', format: 'binary' },
          description: 'Issue images (JPEG, PNG, WEBP, max 5MB each, up to 10)',
        },
      },
    },
  })
  create(
    @Body() createIssueDto: CreateIssueDto,
    @UploadedFiles() files: Express.Multer.File[],
    @Request() req: AuthenticatedRequest,
  ) {
    return this.issuesService.create(createIssueDto, req.user.id, files);
  }

  @Get()
  @ApiOperation({ summary: 'Get all issues' })
  @ApiQuery({
    name: 'sortBy',
    required: false,
    enum: [
      'impactLevel',
      'affectedStudentsCount',
      'supportVotesCount',
      'createdAt',
    ],
  })
  @ApiQuery({ name: 'sortOrder', required: false, enum: ['asc', 'desc'] })
  findAll(
    @Request() req: AuthenticatedRequest,
    @Query('sortBy') sortBy?: string,
    @Query('sortOrder') sortOrder?: string,
  ) {
    return this.issuesService.findAll(
      req.user.id,
      req.user.role,
      req.user.departmentId,
      req.user.isManager,
      sortBy,
      sortOrder,
    );
  }

  @Get('department/stats')
  @Roles(Role.STAFF)
  @ApiOperation({ summary: 'Get department KPI statistics' })
  @ApiResponse({
    status: 200,
    description: 'Return department KPI stats.',
    schema: {
      type: 'object',
      properties: {
        assigned: { type: 'number' },
        inProgress: { type: 'number' },
        overdue: { type: 'number' },
        resolvedThisMonth: { type: 'number' },
      },
    },
  })
  getDepartmentStats(@Request() req: AuthenticatedRequest) {
    return this.issuesService.getDepartmentStats(
      req.user.id,
      req.user.departmentId,
      req.user.isManager ?? false,
    );
  }

  @Get('department/analytics')
  @Roles(Role.STAFF, Role.ADMIN)
  @ApiOperation({ summary: 'Get department analytics' })
  getDepartmentAnalytics(@Request() req: AuthenticatedRequest) {
    return this.issuesService.getDepartmentAnalytics(
      req.user.departmentId,
      req.user.id,
      req.user.isManager ?? false,
    );
  }

  @Patch(':id/status')
  @Roles(Role.STAFF, Role.ADMIN)
  @ApiOperation({ summary: 'Update issue status with validation' })
  @ApiResponse({
    status: 200,
    description: 'Status updated successfully.',
  })
  @ApiResponse({
    status: 400,
    description: 'Invalid status transition.',
  })
  updateStatus(
    @Param('id') id: string,
    @Body() body: UpdateStatusDto,
    @Request() req: AuthenticatedRequest,
  ) {
    return this.issuesService.updateStatus(
      id,
      body.status,
      req.user.id,
      req.user.isManager || req.user.role === Role.ADMIN,
    );
  }

  @Post(':id/after-photo')
  @Roles(Role.STAFF)
  @UseInterceptors(
    FileInterceptor('image', {
      limits: { fileSize: 5 * 1024 * 1024 },
      fileFilter: (_req, file, cb) => {
        const allowedMimes = ['image/jpeg', 'image/png', 'image/webp'];
        if (allowedMimes.includes(file.mimetype)) {
          cb(null, true);
        } else {
          cb(
            new BadRequestException(
              'Only JPEG, PNG, and WEBP images are allowed',
            ),
            false,
          );
        }
      },
    }),
  )
  @ApiOperation({ summary: 'Upload after/completion photo for an issue' })
  @ApiConsumes('multipart/form-data')
  async uploadAfterPhoto(
    @Param('id') id: string,
    @UploadedFile() file: Express.Multer.File,
    @Request() req: AuthenticatedRequest,
  ) {
    if (!file) {
      throw new BadRequestException('No file uploaded');
    }

    return this.issuesService.uploadAfterPhoto(
      id,
      file,
      req.user.id,
      req.user.isManager ?? false,
    );
  }

  @Get(':id/impact')
  @ApiOperation({ summary: 'Get impact summary for an issue' })
  getImpact(@Param('id') id: string, @Request() req: AuthenticatedRequest) {
    return this.issuesService.getImpactSummary(id, req.user.id);
  }

  @Get(':id/affected-breakdown')
  @ApiOperation({ summary: 'Get location breakdown of affected students' })
  getAffectedBreakdown(@Param('id') id: string) {
    return this.issuesService.getAffectedBreakdown(id);
  }

  @Post(':id/affected')
  @Roles(Role.STUDENT)
  @ApiOperation({ summary: 'Mark current student as affected by this issue' })
  markAffected(
    @Param('id') id: string,
    @Body() body: MarkAffectedDto,
    @Request() req: AuthenticatedRequest,
  ) {
    return this.issuesService.markAffected(id, req.user.id, body);
  }

  @Delete(':id/affected')
  @Roles(Role.STUDENT)
  @ApiOperation({ summary: 'Remove affected status for current student' })
  removeAffected(
    @Param('id') id: string,
    @Request() req: AuthenticatedRequest,
  ) {
    return this.issuesService.removeAffected(id, req.user.id);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get an issue by id' })
  findOne(@Param('id') id: string, @Request() req: AuthenticatedRequest) {
    return this.issuesService.findOne(id, req.user.id, req.user.role);
  }

  @Post(':id/upvote')
  @ApiOperation({ summary: 'Toggle upvote for an issue' })
  toggleUpvote(@Param('id') id: string, @Request() req: AuthenticatedRequest) {
    return this.issuesService.toggleUpvote(id, req.user.id);
  }

  @Post(':id/verify')
  @Roles(Role.STUDENT)
  @ApiOperation({ summary: 'Verify issue resolution' })
  verify(
    @Param('id') id: string,
    @Body() body: VerifyIssueDto,
    @Request() req: AuthenticatedRequest,
  ) {
    return this.issuesService.verify(
      id,
      body.resolved,
      req.user.id,
      body.reason,
      body.rating,
      body.feedback,
    );
  }

  @Patch(':id')
  @Roles(Role.ADMIN, Role.STAFF)
  @UseInterceptors(
    FilesInterceptor('images', 10, {
      limits: { fileSize: 5 * 1024 * 1024 },
      fileFilter: (_req, file, cb) => {
        const allowedMimes = ['image/jpeg', 'image/png', 'image/webp'];
        if (allowedMimes.includes(file.mimetype)) {
          cb(null, true);
        } else {
          cb(
            new BadRequestException(
              'Only JPEG, PNG, and WEBP images are allowed',
            ),
            false,
          );
        }
      },
    }),
  )
  @UsePipes(new ValidationPipe())
  @ApiOperation({ summary: 'Update an issue (optional image replacement)' })
  @ApiConsumes('multipart/form-data')
  @ApiBody({
    schema: {
      type: 'object',
      properties: {
        status: { type: 'string', enum: ['REPORTED', 'ASSIGNED', 'IN_PROGRESS', 'VERIFICATION', 'RESOLVED', 'REJECTED'] },
        priority: { type: 'string', enum: ['LOW', 'MEDIUM', 'HIGH', 'CRITICAL'] },
        assignedDepartmentId: { type: 'string', format: 'uuid' },
        assignedStaffId: { type: 'string', format: 'uuid' },
        images: {
          type: 'array',
          items: { type: 'string', format: 'binary' },
          description: 'Replace all existing images (optional)',
        },
      },
    },
  })
  update(
    @Param('id') id: string,
    @Body() updateIssueDto: UpdateIssueDto,
    @UploadedFiles() files: Express.Multer.File[],
  ) {
    return this.issuesService.update(id, updateIssueDto, files);
  }

  @Delete(':id')
  @Roles(Role.ADMIN)
  @ApiOperation({ summary: 'Delete an issue' })
  remove(@Param('id') id: string) {
    return this.issuesService.remove(id);
  }
}
