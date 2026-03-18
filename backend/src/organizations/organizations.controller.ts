import {
  Controller,
  Get,
  Post,
  Put,
  Delete,
  Param,
  Body,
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
} from '@nestjs/swagger';
import { OrganizationsService } from './organizations.service';
import { CreateOrganizationDto } from './dto/create-organization.dto';
import { CreateOrgUserDto } from './dto/create-org-user.dto';
import { Organization } from '../entities/organization.entity';
import { User } from '../entities/user.entity';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { CurrentUser, JwtPayload } from '../auth/decorators/current-user.decorator';
import { Role } from '../config/permissions.config';

@ApiTags('organizations')
@ApiCookieAuth('access_token')
@ApiResponse({ status: 401, description: 'Unauthorized — missing or invalid token' })
@ApiResponse({ status: 403, description: 'Forbidden — insufficient role' })
@Controller('organizations')
@UseGuards(JwtAuthGuard, RolesGuard)
export class OrganizationsController {
  constructor(private readonly orgsService: OrganizationsService) {}

  @Get()
  @Roles(Role.ACCOUNT_MANAGER)
  @ApiOperation({
    summary: 'List all organizations',
    description: '**Required role:** ACCOUNT_MANAGER',
  })
  @ApiResponse({ status: 200, description: 'Array of all organizations', type: [Organization] })
  findAll() {
    return this.orgsService.findAll();
  }

  @Post()
  @Roles(Role.ACCOUNT_MANAGER)
  @ApiOperation({
    summary: 'Create a new organization',
    description: '**Required role:** ACCOUNT_MANAGER',
  })
  @ApiResponse({ status: 201, description: 'Organization created', type: Organization })
  @ApiResponse({ status: 400, description: 'Validation error — invalid name or slug format' })
  @ApiResponse({ status: 409, description: 'Slug already in use' })
  create(@Body() dto: CreateOrganizationDto) {
    return this.orgsService.create(dto);
  }

  @Get('by-slug/:slug')
  @Roles(Role.ACCOUNT_MANAGER, Role.ADMIN, Role.GUEST)
  @ApiOperation({
    summary: 'Get organization by slug',
    description: '**Access:** Public — used for nav branding without login',
  })
  @ApiParam({ name: 'slug', description: 'Organization URL slug', example: 'acme-corp' })
  @ApiResponse({
    status: 200,
    description: 'Organization name lookup result',
    schema: {
      type: 'object',
      properties: {
        id: { type: 'string', example: 'a1b2c3d4-e5f6-7890-abcd-ef1234567890' },
        name: { type: 'string', example: 'Acme Corp' },
        slug: { type: 'string', example: 'acme-corp' },
      },
    },
  })
  @ApiResponse({ status: 404, description: 'Organization not found' })
  findBySlug(@Param('slug') slug: string) {
    return this.orgsService.findBySlug(slug);
  }

  @Get(':id')
  @Roles(Role.ACCOUNT_MANAGER)
  @ApiOperation({
    summary: 'Get organization by ID',
    description: '**Required role:** ACCOUNT_MANAGER',
  })
  @ApiParam({ name: 'id', description: 'Organization UUID', example: 'a1b2c3d4-e5f6-7890-abcd-ef1234567890' })
  @ApiResponse({ status: 200, description: 'Organization detail', type: Organization })
  @ApiResponse({ status: 404, description: 'Organization not found' })
  findOne(@Param('id') id: string) {
    return this.orgsService.findOne(id);
  }

  @Get(':id/users')
  @Roles(Role.ACCOUNT_MANAGER, Role.ADMIN)
  @ApiOperation({
    summary: 'List users in an organization',
    description: '**Required role:** ACCOUNT_MANAGER or ADMIN (own org only for ADMIN)',
  })
  @ApiParam({ name: 'id', description: 'Organization UUID', example: 'a1b2c3d4-e5f6-7890-abcd-ef1234567890' })
  @ApiResponse({ status: 200, description: 'Array of users (passwordHash excluded)', type: [User] })
  @ApiResponse({ status: 404, description: 'Organization not found' })
  findUsers(@Param('id') id: string) {
    return this.orgsService.findUsers(id);
  }

  @Post(':id/users')
  @Roles(Role.ACCOUNT_MANAGER, Role.ADMIN)
  @ApiOperation({
    summary: 'Create an admin user in an organization',
    description: '**Required role:** ACCOUNT_MANAGER (any org) or ADMIN (own org only)',
  })
  @ApiParam({ name: 'id', description: 'Organization UUID', example: 'a1b2c3d4-e5f6-7890-abcd-ef1234567890' })
  @ApiResponse({ status: 201, description: 'Admin user created', type: User })
  @ApiResponse({ status: 400, description: 'Validation error' })
  @ApiResponse({ status: 403, description: 'ADMIN attempted to create user in a different org' })
  @ApiResponse({ status: 404, description: 'Organization not found' })
  @ApiResponse({ status: 409, description: 'Email already in use' })
  createUser(@Param('id') id: string, @Body() dto: CreateOrgUserDto, @CurrentUser() currentUser: JwtPayload) {
    return this.orgsService.createUser(id, dto, currentUser);
  }

  @Put(':id/users/:uid')
  @Roles(Role.ACCOUNT_MANAGER, Role.ADMIN)
  @ApiOperation({
    summary: 'Update a user (password reset)',
    description: '**Required role:** ACCOUNT_MANAGER (any org) or ADMIN (own org only) — supports password updates only',
  })
  @ApiParam({ name: 'id', description: 'Organization UUID', example: 'a1b2c3d4-e5f6-7890-abcd-ef1234567890' })
  @ApiParam({ name: 'uid', description: 'User UUID', example: 'b2c3d4e5-f6a7-8901-bcde-f12345678901' })
  @ApiResponse({ status: 200, description: 'User updated', type: User })
  @ApiResponse({ status: 400, description: 'Validation error' })
  @ApiResponse({ status: 403, description: 'ADMIN attempted to update user in a different org' })
  @ApiResponse({ status: 404, description: 'User not found in this organization' })
  updateUser(
    @Param('id') id: string,
    @Param('uid') uid: string,
    @Body() dto: Partial<CreateOrgUserDto>,
    @CurrentUser() currentUser: JwtPayload,
  ) {
    return this.orgsService.updateUser(id, uid, dto, currentUser);
  }

  @Delete(':id/users/:uid')
  @Roles(Role.ACCOUNT_MANAGER, Role.ADMIN)
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({
    summary: 'Remove a user from an organization',
    description: '**Required role:** ACCOUNT_MANAGER (any org) or ADMIN (own org only)',
  })
  @ApiParam({ name: 'id', description: 'Organization UUID', example: 'a1b2c3d4-e5f6-7890-abcd-ef1234567890' })
  @ApiParam({ name: 'uid', description: 'User UUID', example: 'b2c3d4e5-f6a7-8901-bcde-f12345678901' })
  @ApiResponse({ status: 204, description: 'User removed' })
  @ApiResponse({ status: 403, description: 'ADMIN attempted to remove user from a different org' })
  @ApiResponse({ status: 404, description: 'User not found in this organization' })
  removeUser(@Param('id') id: string, @Param('uid') uid: string, @CurrentUser() currentUser: JwtPayload) {
    return this.orgsService.removeUser(id, uid, currentUser);
  }
}
