import { Module } from '@nestjs/common';
import { IssuesCoreModule } from '../issues/issues-core.module';
import { AuthTokenService } from './auth-token.service';
import { AuthController } from './auth.controller';
import { AuthService } from './auth.service';
import { PasswordResetService } from './password-reset.service';

@Module({
  imports: [IssuesCoreModule],
  controllers: [AuthController],
  providers: [AuthService, AuthTokenService, PasswordResetService],
  exports: [AuthService, AuthTokenService, PasswordResetService],
})
export class AuthModule {}
