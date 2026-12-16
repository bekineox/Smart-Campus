import {
  BadRequestException,
  Body,
  Controller,
  Delete,
  ForbiddenException,
  Get,
  Header,
  HttpCode,
  HttpStatus,
  Param,
  Patch,
  Post,
  Put,
  Query,
  Req,
  UploadedFile,
  UploadedFiles,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import {
  FileFieldsInterceptor,
  FileInterceptor,
  FilesInterceptor,
} from '@nestjs/platform-express';
import { Throttle, ThrottlerGuard } from '@nestjs/throttler';
import type { Request } from 'express';
import { memoryStorage } from 'multer';
import { z } from 'zod';
import {
  SavedCampusZonesSchema,
  SetIssueBlockerSchema,
  type AuthenticatedUser,
  type SetIssueBlockerDto,
} from '@smart-campus/shared';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import {
  RequireAnyPermission,
  RequirePermissions,
} from '../../common/decorators/permissions.decorator';
import { Public } from '../../common/decorators/public.decorator';
import { ZodValidationPipe } from '../../common/pipes/zod-validation.pipe';
import {
  MAX_IMAGE_SIZE_BYTES,
  MAX_ISSUE_IMAGES,
  type UploadedFileLike,
} from '../../common/utils/upload-validation';
import { BuildingWatchService } from './building-watch.service';
import { IssueDiscoveryService } from './issue-discovery.service';
import { IssueService } from './issue.service';
import { WorkBlockerService } from './work-blocker.service';

const UpvoteBodySchema = z
  .object({
    mode: z.enum(['toggle', 'ensure']).optional().default('toggle'),
    markAffected: z.boolean().optional().default(false),
    building: z.string().trim().max(120).optional(),
    floor: z.string().trim().max(60).optional(),
  })
  .strict();

const DeleteCommentImageSchema = z
  .object({
    imageUrl: z.string().trim().min(1, 'Valid comment attachment URL is required').max(1000),
  })
  .strict();

const multerImageOptions = {
  storage: memoryStorage(),
  limits: { fileSize: MAX_IMAGE_SIZE_BYTES },
};

@Controller('issues')
export class IssuesController {
  constructor(
    private readonly issueService: IssueService,
    private readonly discoveryService: IssueDiscoveryService,
    private readonly workBlockerService: WorkBlockerService,
  ) {}

  @Get()
  @RequireAnyPermission('issues:view-all', 'issues:view-assigned', 'issues:view-own')
  list(
    @CurrentUser() user: AuthenticatedUser,
    @Query() query: Record<string, string | undefined>,
  ) {
    return this.issueService.listIssues(user, query);
  }

  @Post()
  @RequirePermissions('issues:create')
  @HttpCode(HttpStatus.CREATED)
  @UseInterceptors(FilesInterceptor('images', MAX_ISSUE_IMAGES, multerImageOptions))
  create(
    @CurrentUser() user: AuthenticatedUser,
    @Body() body: Record<string, unknown>,
    @UploadedFiles() files?: UploadedFileLike[],
  ) {
    return this.issueService.createIssue(body ?? {}, user, files ?? []);
  }

  @Get('duplicates')
  @RequirePermissions('issues:create')
  findDuplicates(
    @CurrentUser() user: AuthenticatedUser,
    @Query() query: Record<string, string | undefined>,
  ) {
    return this.discoveryService.findDuplicates(user, query);
  }

  @Get('location-history')
  @RequireAnyPermission('issues:view-all', 'issues:view-assigned', 'issues:view-own')
  getLocationHistory(
    @CurrentUser() user: AuthenticatedUser,
    @Query() query: Record<string, string | undefined>,
  ) {
    return this.discoveryService.getLocationHistory(user, query);
  }

  @Post('upload')
  @RequirePermissions('comments:create')
  @UseGuards(ThrottlerGuard)
  @Throttle({ default: { limit: 20, ttl: 60_000 } })
  @HttpCode(HttpStatus.OK)
  @UseInterceptors(FileInterceptor('file', multerImageOptions))
  uploadCommentImage(
    @CurrentUser() user: AuthenticatedUser,
    @UploadedFile() file?: UploadedFileLike,
    @Req() req?: Request,
  ) {
    return this.discoveryService.uploadCommentImage(file, user, req);
  }

  @Delete('upload')
  @RequirePermissions('comments:create')
  @UseGuards(ThrottlerGuard)
  @Throttle({ default: { limit: 20, ttl: 60_000 } })
  deleteCommentImage(
    @CurrentUser() user: AuthenticatedUser,
    @Body(new ZodValidationPipe(DeleteCommentImageSchema)) body: { imageUrl: string },
    @Req() req?: Request,
  ) {
    return this.discoveryService.deleteCommentImage(body.imageUrl, user, req);
  }

  @Get(':id')
  getOne(@Param('id') id: string, @CurrentUser() user: AuthenticatedUser) {
    return this.issueService.getIssueById(id, user);
  }

  @Patch(':id')
  @UseInterceptors(FilesInterceptor('images', MAX_ISSUE_IMAGES, multerImageOptions))
  update(
    @Param('id') id: string,
    @CurrentUser() user: AuthenticatedUser,
    @Body() body: Record<string, unknown>,
    @Req() req: Request,
    @UploadedFiles() files?: UploadedFileLike[],
  ) {
    if (!body || typeof body !== 'object' || Array.isArray(body)) {
      throw new BadRequestException('Invalid JSON request body');
    }
    return this.issueService.updateIssue(id, body, files ?? [], user, req);
  }

  @Delete(':id')
  remove(
    @Param('id') id: string,
    @CurrentUser() user: AuthenticatedUser,
    @Body() body: unknown,
    @Req() req: Request,
  ) {
    return this.issueService.deleteIssue(id, user, body, req);
  }

  @Post(':id/affected')
  @HttpCode(HttpStatus.OK)
  markAffected(
    @Param('id') id: string,
    @CurrentUser() user: AuthenticatedUser,
    @Body() body: { building?: string; floor?: string } | undefined,
  ) {
    return this.issueService.markAffected(id, user, body);
  }

  @Delete(':id/affected')
  unmarkAffected(@Param('id') id: string, @CurrentUser() user: AuthenticatedUser) {
    return this.issueService.unmarkAffected(id, user);
  }

  @Get(':id/affected-breakdown')
  getAffectedBreakdown(@Param('id') id: string, @CurrentUser() user: AuthenticatedUser) {
    return this.issueService.getAffectedBreakdown(id, user);
  }

  @Post(':id/after-photo')
  @HttpCode(HttpStatus.OK)
  @UseInterceptors(
    FileFieldsInterceptor(
      [
        { name: 'image', maxCount: 1 },
        { name: 'file', maxCount: 1 },
      ],
      multerImageOptions,
    ),
  )
  uploadAfterPhoto(
    @Param('id') id: string,
    @CurrentUser() user: AuthenticatedUser,
    @UploadedFiles()
    files?: { image?: UploadedFileLike[]; file?: UploadedFileLike[] },
  ) {
    const file = files?.image?.[0] ?? files?.file?.[0];
    return this.issueService.uploadAfterPhoto(id, user, file);
  }

  @Patch(':id/blocker')
  setBlocker(
    @Param('id') id: string,
    @CurrentUser() user: AuthenticatedUser,
    @Body(new ZodValidationPipe(SetIssueBlockerSchema)) body: SetIssueBlockerDto,
    @Req() req: Request,
  ) {
    if (user.role !== 'STAFF' && user.role !== 'ADMIN') {
      throw new ForbiddenException('Forbidden');
    }
    return this.workBlockerService
      .setIssueBlocker(id, body, user, req)
      .then((blocker) => ({ blocker }));
  }

  @Delete(':id/blocker')
  clearBlocker(
    @Param('id') id: string,
    @CurrentUser() user: AuthenticatedUser,
    @Req() req: Request,
  ) {
    if (user.role !== 'STAFF' && user.role !== 'ADMIN') {
      throw new ForbiddenException('Forbidden');
    }
    return this.workBlockerService
      .setIssueBlocker(id, { reason: null, etaNote: null }, user, req)
      .then((blocker) => ({ blocker }));
  }

  @Post(':id/claim')
  @HttpCode(HttpStatus.OK)
  claim(@Param('id') id: string, @CurrentUser() user: AuthenticatedUser) {
    return this.issueService.claimIssue(id, user);
  }

  @Get(':id/comments')
  listComments(@Param('id') id: string, @CurrentUser() user: AuthenticatedUser) {
    return this.issueService.listComments(id, user);
  }

  @Post(':id/comments')
  @RequirePermissions('comments:create')
  @HttpCode(HttpStatus.CREATED)
  createComment(
    @Param('id') id: string,
    @CurrentUser() user: AuthenticatedUser,
    @Body() body: unknown,
  ) {
    return this.issueService.createComment(id, user, body);
  }

  @Patch(':id/comments/:commentId')
  updateComment(
    @Param('id') id: string,
    @Param('commentId') commentId: string,
    @CurrentUser() user: AuthenticatedUser,
    @Body() body: unknown,
  ) {
    return this.issueService.updateComment(id, commentId, user, body);
  }

  @Delete(':id/comments/:commentId')
  deleteComment(
    @Param('id') id: string,
    @Param('commentId') commentId: string,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.issueService.deleteComment(id, commentId, user);
  }

  @Post(':id/escalate')
  @HttpCode(HttpStatus.OK)
  escalate(
    @Param('id') id: string,
    @CurrentUser() user: AuthenticatedUser,
    @Body() body: unknown,
    @Req() req: Request,
  ) {
    return this.issueService.escalateIssue(id, user, body, req);
  }

  @Get(':id/impact')
  getImpact(@Param('id') id: string, @CurrentUser() user: AuthenticatedUser) {
    return this.issueService.getImpact(id, user);
  }

  @Get(':id/mentions')
  getMentions(@Param('id') id: string, @CurrentUser() user: AuthenticatedUser) {
    return this.issueService.getMentionCandidates(id, user);
  }

  @Patch(':id/status')
  updateStatus(
    @Param('id') id: string,
    @CurrentUser() user: AuthenticatedUser,
    @Body() body: unknown,
    @Req() req: Request,
  ) {
    return this.issueService.updateStatus(id, user, body, req);
  }

  @Get(':id/typing')
  getTyping(@Param('id') id: string, @CurrentUser() user: AuthenticatedUser) {
    return this.discoveryService.getTypingStatus(id, user);
  }

  @Post(':id/typing')
  @HttpCode(HttpStatus.OK)
  setTyping(
    @Param('id') id: string,
    @CurrentUser() user: AuthenticatedUser,
    @Body() body: { isTyping?: unknown; isInternal?: unknown },
  ) {
    return this.discoveryService.setTypingStatus(id, user, body);
  }

  @Post(':id/upvote')
  @HttpCode(HttpStatus.OK)
  upvote(
    @Param('id') id: string,
    @CurrentUser() user: AuthenticatedUser,
    @Body() body: unknown,
  ) {
    const parsed = UpvoteBodySchema.parse(body ?? {});
    return this.issueService.upvoteIssue(id, user, parsed);
  }

  @Post(':id/verify')
  @HttpCode(HttpStatus.OK)
  verify(
    @Param('id') id: string,
    @CurrentUser() user: AuthenticatedUser,
    @Body() body: unknown,
    @Req() req: Request,
  ) {
    return this.issueService.verifyIssue(id, user, body, req);
  }
}

@Controller('categories')
export class CategoriesController {
  constructor(private readonly discoveryService: IssueDiscoveryService) {}

  @Public()
  @Get()
  @Header('Cache-Control', 'no-store')
  list() {
    return this.discoveryService.listDynamicCategories();
  }
}

const UpdateZonesBodySchema = z.object({
  savedZones: SavedCampusZonesSchema,
});

@Controller('student/building-watch')
export class StudentBuildingWatchController {
  constructor(private readonly buildingWatchService: BuildingWatchService) {}

  @Get()
  getBuildingWatch(@CurrentUser() user: AuthenticatedUser) {
    if (user.role !== 'STUDENT') {
      throw new ForbiddenException('Only students can view Building Watch.');
    }
    return this.buildingWatchService.getStudentBuildingWatch(user);
  }

  @Put()
  @HttpCode(HttpStatus.OK)
  async updateBuildingWatch(
    @CurrentUser() user: AuthenticatedUser,
    @Body(new ZodValidationPipe(UpdateZonesBodySchema)) body: { savedZones: string[] },
    @Req() req: Request,
  ) {
    if (user.role !== 'STUDENT') {
      throw new ForbiddenException('Only students can update saved campus zones.');
    }
    const saved = await this.buildingWatchService.setStudentSavedZones(
      user,
      body.savedZones,
      req,
    );
    return this.buildingWatchService.getStudentBuildingWatch(user, saved);
  }
}
