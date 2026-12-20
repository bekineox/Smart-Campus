import { Global, Module } from '@nestjs/common';
import { JwtAuthGuard } from '../guards/jwt-auth.guard';
import { AuditService } from './audit.service';
import { CloudinaryService } from './cloudinary.service';
import { PgPubSubService } from './pg-pubsub.service';

@Global()
@Module({
  providers: [AuditService, CloudinaryService, JwtAuthGuard, PgPubSubService],
  exports: [AuditService, CloudinaryService, JwtAuthGuard, PgPubSubService],
})
export class CommonModule {}
