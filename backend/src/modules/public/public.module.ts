import { Module } from '@nestjs/common';
import { IssuesModule } from '../issues/issues.module';
import { PublicController } from './public.controller';
import { PublicService } from './public.service';

@Module({
  imports: [IssuesModule],
  controllers: [PublicController],
  providers: [PublicService],
  exports: [PublicService],
})
export class PublicModule {}
