import {
  Controller,
  Post,
  Body,
  Get,
  Patch,
  UseGuards,
  Request,
  Req,
  BadRequestException,
} from '@nestjs/common';
import { AuthService } from './auth.service';
import type { RegisterDto, LoginDto } from '@smart-campus/shared';
import { JwtAuthGuard } from './jwt-auth.guard';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiBearerAuth,
} from '@nestjs/swagger';
import { Throttle, SkipThrottle } from '@nestjs/throttler';
import type { Request as ExpressRequest } from 'express';
import type { AuthenticatedRequest } from '../common/types/auth.types';
import { ZodValidationPipe } from '../common/pipes/zod-validation.pipe';
import { RegisterSchema, LoginSchema, RefreshTokenSchema, LogoutSchema } from '@smart-campus/shared';

@ApiTags('auth')
@Controller('api/auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Post('register')
  @Throttle({ default: { limit: 5, ttl: 60_000 } })
  @ApiOperation({ summary: 'Register a new user' })
  @ApiResponse({ status: 201, description: 'User successfully registered.' })
  @ApiResponse({ status: 400, description: 'Bad Request.' })
  async register(
    @Body(new ZodValidationPipe(RegisterSchema)) registerDto: RegisterDto,
  ) {
    return this.authService.register(registerDto);
  }

  @Post('login')
  @Throttle({ default: { limit: 5, ttl: 60_000 } })
  @ApiOperation({ summary: 'Log in a user' })
  @ApiResponse({ status: 200, description: 'User successfully logged in.' })
  @ApiResponse({ status: 401, description: 'Unauthorized.' })
  async login(
    @Body(new ZodValidationPipe(LoginSchema)) loginDto: LoginDto,
    @Req() req: ExpressRequest,
  ) {
    const rawIp = req.headers['x-forwarded-for'];
    const ip =
      (Array.isArray(rawIp) ? rawIp[0] : rawIp) ||
      req.socket?.remoteAddress ||
      'unknown';
    const ua = req.headers['user-agent'];
    return this.authService.login(loginDto, ip, ua);
  }

  @Post('refresh')
  @SkipThrottle()
  @ApiOperation({ summary: 'Refresh access token using a refresh token' })
  @ApiResponse({ status: 200, description: 'New token pair issued.' })
  @ApiResponse({ status: 401, description: 'Invalid or expired refresh token.' })
  async refresh(
    @Body(new ZodValidationPipe(RefreshTokenSchema)) body: { refreshToken: string },
    @Req() req: ExpressRequest,
  ) {
    const rawIp = req.headers['x-forwarded-for'];
    const ip =
      (Array.isArray(rawIp) ? rawIp[0] : rawIp) ||
      req.socket?.remoteAddress ||
      'unknown';
    const ua = req.headers['user-agent'];
    return this.authService.refreshTokens(body.refreshToken, ip, ua);
  }

  @Post('logout')
  @SkipThrottle()
  @ApiOperation({ summary: 'Log out the current session' })
  @ApiResponse({ status: 200, description: 'Session logged out.' })
  async logout(
    @Body(new ZodValidationPipe(LogoutSchema)) body: { refreshToken: string },
  ) {
    return this.authService.logout(body.refreshToken);
  }

  @SkipThrottle()
  @UseGuards(JwtAuthGuard)
  @Get('profile')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Get current user profile' })
  @ApiResponse({ status: 200, description: 'Return current user profile.' })
  getProfile(@Request() req: AuthenticatedRequest) {
    return req.user;
  }

  @SkipThrottle()
  @UseGuards(JwtAuthGuard)
  @Patch('profile')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Update current user profile' })
  @ApiResponse({
    status: 200,
    description: 'User profile successfully updated.',
  })
  async updateProfile(
    @Request() req: AuthenticatedRequest,
    @Body() body: { name?: string; departmentId?: string },
  ) {
    return this.authService.updateProfile(req.user.id, body);
  }

  @SkipThrottle()
  @UseGuards(JwtAuthGuard)
  @Post('change-password')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Change user password' })
  @ApiResponse({ status: 200, description: 'Password changed successfully.' })
  @ApiResponse({ status: 401, description: 'Current password is incorrect.' })
  async changePassword(
    @Request() req: AuthenticatedRequest,
    @Body() body: { currentPassword?: string; newPassword?: string },
  ) {
    if (!body.currentPassword || !body.newPassword) {
      throw new BadRequestException('Missing passwords');
    }
    return this.authService.changePassword(
      req.user.id,
      body.currentPassword,
      body.newPassword,
    );
  }

  @SkipThrottle()
  @UseGuards(JwtAuthGuard)
  @Get('security-info')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Get security audit info for current user' })
  @ApiResponse({ status: 200, description: 'Return security info.' })
  async getSecurityInfo(@Request() req: AuthenticatedRequest) {
    return this.authService.getSecurityInfo(req.user.id);
  }

  @SkipThrottle()
  @UseGuards(JwtAuthGuard)
  @Post('toggle-2fa')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Toggle 2FA for current user' })
  @ApiResponse({ status: 200, description: '2FA toggled.' })
  async toggle2FA(@Request() req: AuthenticatedRequest) {
    return this.authService.toggle2FA(req.user.id);
  }

  @SkipThrottle()
  @UseGuards(JwtAuthGuard)
  @Post('logout-all-devices')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Log out of all other devices' })
  @ApiResponse({ status: 200, description: 'All sessions invalidated.' })
  async logoutAllDevices(@Request() req: AuthenticatedRequest) {
    return this.authService.logoutAllDevices(req.user.id);
  }

  @SkipThrottle()
  @UseGuards(JwtAuthGuard)
  @Get('departments')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Get all departments' })
  @ApiResponse({ status: 200, description: 'Return all departments.' })
  async getDepartments() {
    return this.authService.getDepartments();
  }
}
