import { Module } from '@nestjs/common';
import { PublicModule } from '../public/public.module';
import { UnionCmsController } from './union-cms.controller';
import { UnionCmsService } from './union-cms.service';

@Module({
  imports: [PublicModule],
  controllers: [UnionCmsController],
  providers: [UnionCmsService],
  exports: [UnionCmsService],
})
export class UnionCmsModule {}
