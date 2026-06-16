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
} from '@nestjs/common';
import { IssuesService } from './issues.service';
import type {
  CreateIssueDto,
  UpdateIssueDto,
  MarkAffectedDto,
} from '@smart-campus/shared';
import { MarkAffectedSchema } from '@smart-campus/shared';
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
import { BadRequestException } from '@nestjs/common';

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
  uploadFiles(@UploadedFiles() files: Array<any>) {
    return files.map((file) => ({
      url: `http://localhost:3001/uploads/${file.filename}`,
      type: file.mimetype.startsWith('video/') ? 'video' : 'image',
    }));
  }

  @Post()
  @Roles(Role.STUDENT, Role.STAFF)
  @ApiOperation({ summary: 'Create a new issue' })
  create(@Body() createIssueDto: CreateIssueDto, @Request() req: any) {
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
    @Query('sortBy') sortBy?: string,
    @Query('sortOrder') sortOrder?: string,
  ) {
    return this.issuesService.findAll(sortBy, sortOrder);
  }

  @Get(':id/impact')
  @ApiOperation({ summary: 'Get impact summary for an issue' })
  getImpact(@Param('id') id: string, @Request() req: any) {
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
    @Request() req: any,
  ) {
    const parsed = MarkAffectedSchema.safeParse(body);
    if (!parsed.success) {
      throw new BadRequestException(
        parsed.error.errors[0]?.message ?? 'Invalid request body',
      );
    }
    return this.issuesService.markAffected(id, req.user.id, parsed.data);
  }

  @Delete(':id/affected')
  @Roles(Role.STUDENT)
  @ApiOperation({ summary: 'Remove affected status for current student' })
  removeAffected(@Param('id') id: string, @Request() req: any) {
    return this.issuesService.removeAffected(id, req.user.id);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get an issue by id' })
  findOne(@Param('id') id: string, @Request() req: any) {
    return this.issuesService.findOne(id, req.user.id);
  }

  @Post(':id/upvote')
  @ApiOperation({ summary: 'Toggle upvote for an issue' })
  toggleUpvote(@Param('id') id: string, @Request() req: any) {
    return this.issuesService.toggleUpvote(id, req.user.id);
  }

  @Post(':id/verify')
  @Roles(Role.STUDENT)
  @ApiOperation({ summary: 'Verify issue resolution' })
  verify(
    @Param('id') id: string,
    @Body() body: { resolved: boolean; reason?: string },
    @Request() req: any,
  ) {
    return this.issuesService.verify(
      id,
      body.resolved,
      req.user.id,
      body.reason,
    );
  }

  @Patch(':id')
  @Roles(Role.ADMIN, Role.STAFF)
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
