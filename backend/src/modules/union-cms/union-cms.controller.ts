import {
  BadRequestException,
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  NotFoundException,
  Param,
  Patch,
  Post,
  Put,
  Query,
  Req,
  Res,
  UploadedFile,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import type { Request, Response } from 'express';
import { memoryStorage } from 'multer';
import {
  InboxReviewUpdateSchema,
  isUnionCmsResource,
  PageBlockUpsertSchema,
  type AuthenticatedUser,
  type InboxReviewUpdateDto,
  type PageBlockUpsertDto,
} from '@smart-campus/shared';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { RequirePermissions } from '../../common/decorators/permissions.decorator';
import { ZodValidationPipe } from '../../common/pipes/zod-validation.pipe';
import {
  MAX_IMAGE_SIZE_BYTES,
  MAX_VIDEO_SIZE_BYTES,
  type UploadedFileLike,
} from '../../common/utils/upload-validation';
import { UnionCmsService } from './union-cms.service';

@RequirePermissions('union:cms')
@Controller('union-cms')
export class UnionCmsController {
  constructor(private readonly unionCmsService: UnionCmsService) {}

  @Get('blocks')
  listBlocks(@Query('pageKey') pageKey?: string) {
    return this.unionCmsService.listBlocks(pageKey);
  }

  @Put('blocks')
  upsertBlock(
    @CurrentUser() user: AuthenticatedUser,
    @Body(new ZodValidationPipe(PageBlockUpsertSchema)) body: PageBlockUpsertDto,
    @Req() req: Request,
  ) {
    return this.unionCmsService.upsertBlock(user, body, req);
  }

  @Delete('blocks')
  deleteBlock(
    @CurrentUser() user: AuthenticatedUser,
    @Query('pageKey') pageKey: string | undefined,
    @Query('sectionKey') sectionKey: string | undefined,
    @Req() req: Request,
  ) {
    return this.unionCmsService.deleteBlock(user, pageKey, sectionKey, req);
  }

  @Get('inbox')
  getInbox() {
    return this.unionCmsService.getInbox();
  }

  @Patch('inbox')
  reviewInbox(
    @CurrentUser() user: AuthenticatedUser,
    @Body(new ZodValidationPipe(InboxReviewUpdateSchema)) body: InboxReviewUpdateDto,
    @Req() req: Request,
  ) {
    return this.unionCmsService.reviewInbox(user, body, req);
  }

  @Post('media')
  @HttpCode(HttpStatus.CREATED)
  @UseInterceptors(
    FileInterceptor('file', {
      storage: memoryStorage(),
      limits: { fileSize: MAX_IMAGE_SIZE_BYTES },
    }),
  )
  uploadMedia(
    @CurrentUser() user: AuthenticatedUser,
    @UploadedFile() file: UploadedFileLike | undefined,
    @Req() req: Request,
  ) {
    return this.unionCmsService.uploadMedia(user, file, req);
  }

  @Post('video/signature')
  @HttpCode(HttpStatus.OK)
  createVideoUploadSignature(
    @CurrentUser() user: AuthenticatedUser,
    @Req() req: Request,
  ) {
    return this.unionCmsService.createVideoUploadSignature(user, req);
  }

  @Post('video')
  @HttpCode(HttpStatus.CREATED)
  @UseInterceptors(
    FileInterceptor('file', {
      storage: memoryStorage(),
      limits: { fileSize: MAX_VIDEO_SIZE_BYTES },
    }),
  )
  uploadVideo(
    @CurrentUser() user: AuthenticatedUser,
    @UploadedFile() file: UploadedFileLike | undefined,
    @Req() req: Request,
  ) {
    return this.unionCmsService.uploadVideoMedia(user, file, req);
  }

  @Delete('media')
  deleteMedia(
    @CurrentUser() user: AuthenticatedUser,
    @Body() body: { imageUrl?: unknown; publicId?: unknown } | undefined,
    @Req() req: Request,
  ) {
    return this.unionCmsService.deleteMedia(user, body, req);
  }

  @Get(':resource')
  async listResource(@Param('resource') resource: string) {
    if (!isUnionCmsResource(resource)) {
      throw new NotFoundException('Unknown CMS resource');
    }
    const items = await this.unionCmsService.listResource(resource);
    return { items };
  }

  @Post(':resource')
  async createResource(
    @CurrentUser() user: AuthenticatedUser,
    @Param('resource') resource: string,
    @Body() body: unknown,
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
  ) {
    if (!isUnionCmsResource(resource)) {
      throw new NotFoundException('Unknown CMS resource');
    }
    const result = await this.unionCmsService.saveResource(user, resource, body, req);
    res.status(result.status);
    return result.body;
  }

  @Patch(':resource')
  async updateResource(
    @CurrentUser() user: AuthenticatedUser,
    @Param('resource') resource: string,
    @Body() body: unknown,
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
  ) {
    if (!isUnionCmsResource(resource)) {
      throw new NotFoundException('Unknown CMS resource');
    }
    const result = await this.unionCmsService.saveResource(user, resource, body, req);
    res.status(result.status);
    return result.body;
  }

  @Delete(':resource')
  deleteResource(
    @CurrentUser() user: AuthenticatedUser,
    @Param('resource') resource: string,
    @Query('id') id: string | undefined,
    @Req() req: Request,
  ) {
    if (!isUnionCmsResource(resource)) {
      throw new NotFoundException('Unknown CMS resource');
    }
    const cleanId = id?.trim();
    if (!cleanId) {
      throw new BadRequestException('Missing id query parameter');
    }
    return this.unionCmsService.deleteResource(user, resource, cleanId, req);
  }
}
