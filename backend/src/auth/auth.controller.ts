import {
  Controller,
  Post,
  Get,
  Patch,
  Body,
  Res,
  HttpCode,
  HttpStatus,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiCookieAuth } from '@nestjs/swagger';
import { Response } from 'express';
import { AuthService } from './auth.service';
import { LoginDto } from './dto/login.dto';
import { ChangePasswordDto } from './dto/change-password.dto';
import { CurrentUser, JwtPayload } from './decorators/current-user.decorator';
import { Public } from './decorators/public.decorator';

@ApiTags('auth')
@ApiCookieAuth('access_token')
@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Public()
  @Post('login')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Log in and receive an auth cookie',
    description: '**Access:** Public — accepts ADMIN or ACCOUNT_MANAGER credentials; sets an httpOnly `access_token` cookie on success',
  })
  @ApiResponse({
    status: 200,
    description: 'Login successful — access_token cookie set',
    schema: {
      type: 'object',
      properties: {
        sub: { type: 'string', example: 'a1b2c3d4-e5f6-7890-abcd-ef1234567890' },
        email: { type: 'string', example: 'admin@acme-corp.local' },
        role: { type: 'string', enum: ['ADMIN', 'ACCOUNT_MANAGER'], example: 'ADMIN' },
        organizationId: { type: 'string', nullable: true, example: 'a1b2c3d4-e5f6-7890-abcd-ef1234567890' },
        orgSlug: { type: 'string', nullable: true, example: 'acme-corp' },
      },
    },
  })
  @ApiResponse({ status: 400, description: 'Validation error — invalid email or password too short' })
  @ApiResponse({ status: 401, description: 'Invalid credentials' })
  async login(@Body() dto: LoginDto, @Res({ passthrough: true }) res: Response) {
    return this.authService.login(dto.email, dto.password, res);
  }

  @Post('logout')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Log out — clears auth cookie',
    description: '**Access:** Any authenticated user',
  })
  @ApiResponse({ status: 200, description: 'Logged out — access_token cookie cleared', schema: { type: 'object', properties: { message: { type: 'string', example: 'Logged out' } } } })
  @ApiResponse({ status: 401, description: 'Unauthorized — no valid session' })
  logout(@Res({ passthrough: true }) res: Response) {
    this.authService.logout(res);
    return { message: 'Logged out' };
  }

  @Get('me')
  @ApiOperation({
    summary: 'Get current JWT payload',
    description: '**Access:** Any authenticated user — returns the decoded token fields',
  })
  @ApiResponse({
    status: 200,
    description: 'Decoded JWT payload',
    schema: {
      type: 'object',
      properties: {
        sub: { type: 'string', example: 'a1b2c3d4-e5f6-7890-abcd-ef1234567890' },
        email: { type: 'string', example: 'admin@acme-corp.local' },
        role: { type: 'string', enum: ['ADMIN', 'ACCOUNT_MANAGER'], example: 'ADMIN' },
        organizationId: { type: 'string', nullable: true, example: 'a1b2c3d4-e5f6-7890-abcd-ef1234567890' },
        orgSlug: { type: 'string', nullable: true, example: 'acme-corp' },
      },
    },
  })
  @ApiResponse({ status: 401, description: 'Unauthorized — missing or invalid token' })
  me(@CurrentUser() user: JwtPayload) {
    return user;
  }

  @Get('profile')
  @ApiOperation({
    summary: 'Get full profile for the logged-in user',
    description: '**Required role:** ADMIN — includes email, role, org slug, and account creation date',
  })
  @ApiResponse({
    status: 200,
    description: 'Full user profile',
    schema: {
      type: 'object',
      properties: {
        id: { type: 'string', example: 'a1b2c3d4-e5f6-7890-abcd-ef1234567890' },
        email: { type: 'string', example: 'admin@acme-corp.local' },
        role: { type: 'string', example: 'ADMIN' },
        organizationId: { type: 'string', example: 'a1b2c3d4-e5f6-7890-abcd-ef1234567890' },
        orgSlug: { type: 'string', example: 'acme-corp' },
        createdAt: { type: 'string', example: '2024-01-15T10:00:00.000Z' },
      },
    },
  })
  @ApiResponse({ status: 401, description: 'Unauthorized — missing or invalid token' })
  @ApiResponse({ status: 403, description: 'Forbidden — ADMIN only' })
  profile(@CurrentUser() user: JwtPayload) {
    return this.authService.getProfile(user.sub!);
  }

  @Patch('me/password')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({
    summary: 'Change own password',
    description: '**Required role:** ADMIN',
  })
  @ApiResponse({ status: 204, description: 'Password changed successfully' })
  @ApiResponse({ status: 400, description: 'Current password incorrect or new password too short (min 6 chars)' })
  @ApiResponse({ status: 401, description: 'Unauthorized — missing or invalid token' })
  @ApiResponse({ status: 403, description: 'Forbidden — ADMIN only' })
  async changePassword(
    @CurrentUser() user: JwtPayload,
    @Body() dto: ChangePasswordDto,
  ) {
    await this.authService.changePassword(user.sub!, dto.currentPassword, dto.newPassword);
  }
}
