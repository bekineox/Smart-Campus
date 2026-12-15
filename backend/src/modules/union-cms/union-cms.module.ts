import { Module } from '@nestjs/common';
import { UnionCmsController } from './union-cms.controller';
import { UnionCmsService } from './union-cms.service';

@Module({
  controllers: [UnionCmsController],
  providers: [UnionCmsService],
  exports: [UnionCmsService],
})
export class UnionCmsModule {}
