import { Global, Module } from '@nestjs/common';
import { JwtAuthGuard } from '../guards/jwt-auth.guard';
import { AuditService } from './audit.service';
import { CloudinaryService } from './cloudinary.service';

@Global()
@Module({
  providers: [AuditService, CloudinaryService, JwtAuthGuard],
  exports: [AuditService, CloudinaryService, JwtAuthGuard],
})
export class CommonModule {}
