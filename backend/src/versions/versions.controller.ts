import {
  Controller,
  Get,
  Post,
  Put,
  Delete,
  Param,
  Body,
  Query,
  HttpCode,
  HttpStatus,
  UseGuards,
} from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiCookieAuth,
  ApiParam,
  ApiQuery,
} from '@nestjs/swagger';
import { VersionsService } from './versions.service';
import { CreateVersionDto } from './dto/create-version.dto';
import { UpdateVersionDto } from './dto/update-version.dto';
import { Version } from '../entities/version.entity';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { CurrentUser, JwtPayload } from '../auth/decorators/current-user.decorator';
import { Role } from '../config/permissions.config';

@ApiTags('versions')
@ApiCookieAuth('access_token')
@ApiResponse({ status: 401, description: 'Unauthorized — missing or invalid token' })
@ApiResponse({ status: 403, description: 'Forbidden — insufficient role' })
@Controller('services/:serviceId/versions')
@UseGuards(JwtAuthGuard, RolesGuard)
export class VersionsController {
  constructor(private readonly versionsService: VersionsService) {}

  @Get()
  @ApiOperation({
    summary: 'List versions of a service (newest first)',
    description: '**Access:** Public (published services only) · ADMIN / ACCOUNT_MANAGER (any status)',
  })
  @ApiParam({ name: 'serviceId', description: 'Service UUID', example: 'a1b2c3d4-e5f6-7890-abcd-ef1234567890' })
  @ApiQuery({
    name: 'orgSlug',
    required: false,
    description: 'Org slug — required for ACCOUNT_MANAGER and unauthenticated requests',
    example: 'acme-corp',
  })
  @ApiResponse({ status: 200, description: 'Versions sorted by releasedAt DESC', type: [Version] })
  @ApiResponse({ status: 404, description: 'Service not found or not published (public access)' })
  findAll(
    @Param('serviceId') serviceId: string,
    @Query('orgSlug') orgSlug: string | undefined,
    @CurrentUser() user: JwtPayload | null,
  ) {
    return this.versionsService.findAll(serviceId, user, orgSlug);
  }

  @Get(':vid')
  @ApiOperation({
    summary: 'Get a specific version',
    description: '**Access:** Public (published services only) · ADMIN / ACCOUNT_MANAGER (any status)',
  })
  @ApiParam({ name: 'serviceId', description: 'Service UUID', example: 'a1b2c3d4-e5f6-7890-abcd-ef1234567890' })
  @ApiParam({ name: 'vid', description: 'Version UUID', example: 'b2c3d4e5-f6a7-8901-bcde-f12345678901' })
  @ApiQuery({
    name: 'orgSlug',
    required: false,
    description: 'Org slug — required for ACCOUNT_MANAGER and unauthenticated requests',
    example: 'acme-corp',
  })
  @ApiResponse({ status: 200, description: 'Version detail', type: Version })
  @ApiResponse({ status: 404, description: 'Version not found or parent service not published (public access)' })
  findOne(
    @Param('serviceId') serviceId: string,
    @Param('vid') vid: string,
    @Query('orgSlug') orgSlug: string | undefined,
    @CurrentUser() user: JwtPayload | null,
  ) {
    return this.versionsService.findOne(serviceId, vid, user, orgSlug);
  }

  @Post()
  @Roles(Role.ADMIN, Role.ACCOUNT_MANAGER)
  @ApiOperation({
    summary: 'Add a version to a service',
    description: '**Required role:** ADMIN',
  })
  @ApiParam({ name: 'serviceId', description: 'Service UUID', example: 'a1b2c3d4-e5f6-7890-abcd-ef1234567890' })
  @ApiResponse({ status: 201, description: 'Version created', type: Version })
  @ApiResponse({ status: 400, description: 'Validation error' })
  @ApiResponse({ status: 404, description: 'Parent service not found' })
  create(
    @Param('serviceId') serviceId: string,
    @Body() dto: CreateVersionDto,
    @CurrentUser() user: JwtPayload,
  ) {
    return this.versionsService.create(serviceId, dto, user);
  }

  @Put(':vid')
  @Roles(Role.ADMIN, Role.ACCOUNT_MANAGER)
  @ApiOperation({
    summary: 'Update a version',
    description: '**Required role:** ADMIN — all fields are optional; only provided fields are updated',
  })
  @ApiParam({ name: 'serviceId', description: 'Service UUID', example: 'a1b2c3d4-e5f6-7890-abcd-ef1234567890' })
  @ApiParam({ name: 'vid', description: 'Version UUID', example: 'b2c3d4e5-f6a7-8901-bcde-f12345678901' })
  @ApiResponse({ status: 200, description: 'Version updated', type: Version })
  @ApiResponse({ status: 400, description: 'Validation error' })
  @ApiResponse({ status: 404, description: 'Version not found' })
  update(
    @Param('serviceId') serviceId: string,
    @Param('vid') vid: string,
    @Body() dto: UpdateVersionDto,
    @CurrentUser() user: JwtPayload,
  ) {
    return this.versionsService.update(serviceId, vid, dto, user);
  }

  @Delete(':vid')
  @Roles(Role.ADMIN, Role.ACCOUNT_MANAGER)
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({
    summary: 'Delete a version',
    description: '**Required role:** ADMIN',
  })
  @ApiParam({ name: 'serviceId', description: 'Service UUID', example: 'a1b2c3d4-e5f6-7890-abcd-ef1234567890' })
  @ApiParam({ name: 'vid', description: 'Version UUID', example: 'b2c3d4e5-f6a7-8901-bcde-f12345678901' })
  @ApiResponse({ status: 204, description: 'Version deleted' })
  @ApiResponse({ status: 404, description: 'Version not found' })
  remove(
    @Param('serviceId') serviceId: string,
    @Param('vid') vid: string,
    @CurrentUser() user: JwtPayload,
  ) {
    return this.versionsService.remove(serviceId, vid, user);
  }
}
