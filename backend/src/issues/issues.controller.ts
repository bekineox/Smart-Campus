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
  Query,
  BadRequestException,
  UsePipes,
} from '@nestjs/common';
import type { AuthenticatedRequest } from '../common/types/auth.types';
import { IssuesService } from './issues.service';
import type {
  CreateIssueDto,
  UpdateIssueDto,
  MarkAffectedDto,
} from '@smart-campus/shared';
import { ZodValidationPipe } from '../common/pipes/zod-validation.pipe';
import {
  CreateIssueSchema,
  UpdateIssueSchema,
  MarkAffectedSchema,
} from '@smart-campus/shared';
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
} from '@nestjs/swagger';
import { AnyFilesInterceptor } from '@nestjs/platform-express';
import { diskStorage } from 'multer';
import { extname } from 'path';

interface UploadedFile {
  filename: string;
  mimetype: string;
  originalname: string;
}

@ApiTags('issues')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('api/issues')
export class IssuesController {
  constructor(private readonly issuesService: IssuesService) {}

  @Post('upload')
  @Roles(Role.STUDENT, Role.STAFF)
  @UseInterceptors(
    AnyFilesInterceptor({
      storage: diskStorage({
        destination: './uploads',
        filename: (req, file, cb) => {
          const randomName = Array(32)
            .fill(null)
            .map(() => Math.round(Math.random() * 16).toString(16))
            .join('');
          cb(null, `${randomName}${extname(file.originalname)}`);
        },
      }),
    }),
  )
  @ApiOperation({ summary: 'Upload file evidence (photos/videos)' })
  uploadFiles(@UploadedFiles() files: UploadedFile[]) {
    return files.map((file) => ({
      url: `http://localhost:3001/uploads/${file.filename}`,
      type: file.mimetype.startsWith('video/') ? 'video' : 'image',
    }));
  }

  @Post()
  @Roles(Role.STUDENT, Role.STAFF)
  @UsePipes(new ZodValidationPipe(CreateIssueSchema))
  @ApiOperation({ summary: 'Create a new issue' })
  create(
    @Body() createIssueDto: CreateIssueDto,
    @Request() req: AuthenticatedRequest,
  ) {
    return this.issuesService.create(createIssueDto, req.user.id);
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

  @Get(':id/work-logs')
  @ApiOperation({ summary: 'Get work logs for an issue' })
  getWorkLogs(@Param('id') id: string) {
    return this.issuesService.getWorkLogs(id);
  }

  @Post(':id/work-logs')
  @Roles(Role.STAFF)
  @ApiOperation({ summary: 'Add a work log entry' })
  addWorkLog(
    @Param('id') id: string,
    @Body() body: { message: string },
    @Request() req: AuthenticatedRequest,
  ) {
    if (!body.message || body.message.trim().length === 0) {
      throw new BadRequestException('Message cannot be empty');
    }
    return this.issuesService.addWorkLog(
      id,
      req.user.id,
      body.message,
      req.user.isManager,
    );
  }

  @Patch(':id/status')
  @Roles(Role.STAFF)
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
    @Body() body: { status: string },
    @Request() req: AuthenticatedRequest,
  ) {
    return this.issuesService.updateStatus(
      id,
      body.status,
      req.user.id,
      req.user.isManager,
    );
  }

  @Post(':id/after-photo')
  @Roles(Role.STAFF)
  @UseInterceptors(
    AnyFilesInterceptor({
      storage: diskStorage({
        destination: './uploads',
        filename: (req, file, cb) => {
          const randomName = Array(32)
            .fill(null)
            .map(() => Math.round(Math.random() * 16).toString(16))
            .join('');
          cb(null, `${randomName}${extname(file.originalname)}`);
        },
      }),
    }),
  )
  @ApiOperation({ summary: 'Upload after/completion photo for an issue' })
  async uploadAfterPhoto(
    @Param('id') id: string,
    @UploadedFiles() files: UploadedFile[],
    @Request() req: AuthenticatedRequest,
  ) {
    if (!files || files.length === 0) {
      throw new BadRequestException('No file uploaded');
    }

    const file = files[0];
    const imageUrl = `http://localhost:3001/uploads/${file.filename}`;

    return this.issuesService.uploadAfterPhoto(
      id,
      imageUrl,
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
  @UsePipes(new ZodValidationPipe(MarkAffectedSchema))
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
    @Body()
    body: {
      resolved: boolean;
      reason?: string;
      rating?: number;
      feedback?: string;
    },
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
  @UsePipes(new ZodValidationPipe(UpdateIssueSchema))
  @ApiOperation({ summary: 'Update an issue' })
  update(@Param('id') id: string, @Body() updateIssueDto: UpdateIssueDto) {
    return this.issuesService.update(id, updateIssueDto);
  }

  @Delete(':id')
  @Roles(Role.ADMIN)
  @ApiOperation({ summary: 'Delete an issue' })
  remove(@Param('id') id: string) {
    return this.issuesService.remove(id);
  }
}
