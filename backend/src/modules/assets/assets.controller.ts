import {
  Body,
  Controller,
  Delete,
  Get,
  Header,
  HttpCode,
  HttpStatus,
  Param,
  Post,
  Req,
} from '@nestjs/common';
import type { Request } from 'express';
import type { AuthenticatedUser } from '@smart-campus/shared';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { RequirePermissions } from '../../common/decorators/permissions.decorator';
import { Public } from '../../common/decorators/public.decorator';
import { ZodValidationPipe } from '../../common/pipes/zod-validation.pipe';
import {
  AssetsService,
  UpsertCampusAssetSchema,
  type UpsertCampusAssetDto,
} from './assets.service';

@Controller('assets')
export class AssetsController {
  constructor(private readonly assetsService: AssetsService) {}

  @Public()
  @Get()
  @Header('Cache-Control', 'no-store')
  listAssets() {
    return this.assetsService.listAssets();
  }

  @Post()
  @RequirePermissions('assets:manage')
  @HttpCode(HttpStatus.CREATED)
  upsertAsset(
    @CurrentUser() user: AuthenticatedUser,
    @Body(new ZodValidationPipe(UpsertCampusAssetSchema)) body: UpsertCampusAssetDto,
    @Req() req: Request,
  ) {
    return this.assetsService.upsertAsset(user, body, req);
  }

  @Delete(':assetId')
  @RequirePermissions('assets:manage')
  deleteAsset(
    @CurrentUser() user: AuthenticatedUser,
    @Param('assetId') assetId: string,
    @Req() req: Request,
  ) {
    return this.assetsService.deleteAsset(user, assetId, req);
  }
}
