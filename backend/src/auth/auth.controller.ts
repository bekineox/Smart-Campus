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

@ApiTags('auth')
@Controller('api/auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Post('register')
  @ApiOperation({ summary: 'Register a new user' })
  @ApiResponse({ status: 201, description: 'User successfully registered.' })
  @ApiResponse({ status: 400, description: 'Bad Request.' })
  async register(@Body() registerDto: RegisterDto) {
    return this.authService.register(registerDto);
  }

  @Post('login')
  @ApiOperation({ summary: 'Log in a user' })
  @ApiResponse({ status: 200, description: 'User successfully logged in.' })
  @ApiResponse({ status: 401, description: 'Unauthorized.' })
  async login(@Body() loginDto: LoginDto, @Req() req: any) {
    const ip = req.headers['x-forwarded-for'] || req.socket?.remoteAddress || 'unknown';
    const ua = req.headers['user-agent'] || null;
    return this.authService.login(loginDto, ip, ua);
  }

  @UseGuards(JwtAuthGuard)
  @Get('profile')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Get current user profile' })
  @ApiResponse({ status: 200, description: 'Return current user profile.' })
  getProfile(@Request() req: any) {
    return req.user;
  }

  @UseGuards(JwtAuthGuard)
  @Patch('profile')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Update current user profile' })
  @ApiResponse({
    status: 200,
    description: 'User profile successfully updated.',
  })
  async updateProfile(
    @Request() req: any,
    @Body() body: { name?: string; departmentId?: string },
  ) {
    return this.authService.updateProfile(req.user.id, body);
  }

  @UseGuards(JwtAuthGuard)
  @Post('change-password')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Change user password' })
  @ApiResponse({ status: 200, description: 'Password changed successfully.' })
  @ApiResponse({ status: 401, description: 'Current password is incorrect.' })
  async changePassword(
    @Request() req: any,
    @Body() body: { currentPassword?: string; newPassword?: string },
  ) {
    if (!body.currentPassword || !body.newPassword) {
      throw new BadRequestException('Missing passwords');
    }
    return this.authService.changePassword(req.user.id, body.currentPassword, body.newPassword);
  }

  @UseGuards(JwtAuthGuard)
  @Get('security-info')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Get security audit info for current user' })
  @ApiResponse({ status: 200, description: 'Return security info.' })
  async getSecurityInfo(@Request() req: any) {
    return this.authService.getSecurityInfo(req.user.id);
  }

  @UseGuards(JwtAuthGuard)
  @Post('toggle-2fa')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Toggle 2FA for current user' })
  @ApiResponse({ status: 200, description: '2FA toggled.' })
  async toggle2FA(@Request() req: any) {
    return this.authService.toggle2FA(req.user.id);
  }

  @UseGuards(JwtAuthGuard)
  @Post('logout-all-devices')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Log out of all other devices' })
  @ApiResponse({ status: 200, description: 'All sessions invalidated.' })
  async logoutAllDevices(@Request() req: any) {
    return this.authService.logoutAllDevices(req.user.id);
  }

  @UseGuards(JwtAuthGuard)
  @Get('departments')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Get all departments' })
  @ApiResponse({ status: 200, description: 'Return all departments.' })
  async getDepartments() {
    return this.authService.getDepartments();
  }
}
