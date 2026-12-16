import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Post,
  Query,
  Res,
} from '@nestjs/common';
import type { Response } from 'express';
import {
  PublicUnionIntakeSchema,
  type PublicUnionIntakeDto,
} from '@smart-campus/shared';
import { Public } from '../../common/decorators/public.decorator';
import { ZodValidationPipe } from '../../common/pipes/zod-validation.pipe';
import { PublicService } from './public.service';

@Public()
@Controller('public')
export class PublicController {
  constructor(private readonly publicService: PublicService) {}

  @Get('overview')
  async getOverview(@Res({ passthrough: true }) res: Response) {
    const { payload, cacheControl } = await this.publicService.getOverview();
    res.setHeader('Cache-Control', cacheControl);
    return payload;
  }

  @Get('union-content')
  async getUnionContent(
    @Res({ passthrough: true }) res: Response,
    @Query('pageKey') pageKey?: string,
  ) {
    res.setHeader('Cache-Control', 'no-store');
    return this.publicService.getUnionContent(pageKey);
  }

  @Post('union-intake')
  @HttpCode(HttpStatus.CREATED)
  submitUnionIntake(
    @Body(new ZodValidationPipe(PublicUnionIntakeSchema)) body: PublicUnionIntakeDto,
  ) {
    return this.publicService.submitUnionIntake(body);
  }
}
