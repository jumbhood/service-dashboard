import {
  Controller,
  Get,
  Post,
  Put,
  Delete,
  Patch,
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
  ApiExtraModels,
} from '@nestjs/swagger';
import { ServicesService } from './services.service';
import { CreateServiceDto } from './dto/create-service.dto';
import { UpdateServiceDto } from './dto/update-service.dto';
import { ListServicesDto } from './dto/list-services.dto';
import {
  PaginatedServicesDto,
  ServiceStatsDto,
} from './dto/service-responses.dto';
import { Service } from '../entities/service.entity';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { CurrentUser, JwtPayload } from '../auth/decorators/current-user.decorator';
import { Role } from '../config/permissions.config';

@ApiTags('services')
@ApiCookieAuth('access_token')
@ApiResponse({ status: 401, description: 'Unauthorized — missing or invalid token' })
@ApiResponse({ status: 403, description: 'Forbidden — insufficient role' })
@ApiExtraModels(PaginatedServicesDto, ServiceStatsDto)
@Controller('services')
@UseGuards(JwtAuthGuard, RolesGuard)
export class ServicesController {
  constructor(private readonly servicesService: ServicesService) {}

  @Get()
  @ApiOperation({
    summary: 'List services (paginated)',
    description:
      '**Access:** Public (published only) · ADMIN (all services for own org) · ACCOUNT_MANAGER (all services, requires `orgSlug`)\n\n' +
      'Returns `{ data: ServiceListItem[], meta: { total, page, limit, totalPages } }`',
  })
  @ApiResponse({ status: 200, description: 'Paginated list of services', type: PaginatedServicesDto })
  findAll(@Query() query: ListServicesDto, @CurrentUser() user: JwtPayload | null) {
    return this.servicesService.findAll(query, user);
  }

  @Get('stats')
  @Roles(Role.ADMIN, Role.ACCOUNT_MANAGER)
  @ApiOperation({
    summary: 'Get service counts for an org',
    description: '**Required role:** ADMIN or ACCOUNT_MANAGER — returns total, published, and unpublished counts',
  })
  @ApiQuery({
    name: 'orgSlug',
    required: false,
    description: 'Org slug — required for ACCOUNT_MANAGER to scope the query',
    example: 'acme-corp',
  })
  @ApiResponse({ status: 200, description: 'Service counts', type: ServiceStatsDto })
  getStats(@Query('orgSlug') orgSlug: string | undefined, @CurrentUser() user: JwtPayload | null) {
    return this.servicesService.getStats(user, orgSlug);
  }

  @Get(':id')
  @ApiOperation({
    summary: 'Get service by ID',
    description: '**Access:** Public (published services only) · ADMIN / ACCOUNT_MANAGER (any status)',
  })
  @ApiParam({ name: 'id', description: 'Service UUID', example: 'a1b2c3d4-e5f6-7890-abcd-ef1234567890' })
  @ApiQuery({
    name: 'orgSlug',
    required: false,
    description: 'Org slug — required for ACCOUNT_MANAGER and unauthenticated requests',
    example: 'acme-corp',
  })
  @ApiResponse({ status: 200, description: 'Service detail', type: Service })
  @ApiResponse({ status: 404, description: 'Service not found or not published (public access)' })
  findOne(@Param('id') id: string, @Query('orgSlug') orgSlug: string | undefined, @CurrentUser() user: JwtPayload | null) {
    return this.servicesService.findOne(id, user, orgSlug);
  }

  @Post()
  @Roles(Role.ADMIN, Role.ACCOUNT_MANAGER)
  @ApiOperation({
    summary: 'Create a new service (starts unpublished)',
    description: '**Required role:** ADMIN',
  })
  @ApiResponse({ status: 201, description: 'Service created (published = false)', type: Service })
  @ApiResponse({ status: 400, description: 'Validation error' })
  create(@Body() dto: CreateServiceDto, @CurrentUser() user: JwtPayload) {
    return this.servicesService.create(dto, user);
  }

  @Put(':id')
  @Roles(Role.ADMIN, Role.ACCOUNT_MANAGER)
  @ApiOperation({
    summary: 'Rename a service',
    description: '**Required role:** ADMIN',
  })
  @ApiParam({ name: 'id', description: 'Service UUID', example: 'a1b2c3d4-e5f6-7890-abcd-ef1234567890' })
  @ApiResponse({ status: 200, description: 'Service updated', type: Service })
  @ApiResponse({ status: 400, description: 'Validation error' })
  @ApiResponse({ status: 404, description: 'Service not found' })
  update(
    @Param('id') id: string,
    @Body() dto: UpdateServiceDto,
    @CurrentUser() user: JwtPayload,
  ) {
    return this.servicesService.update(id, dto, user);
  }

  @Delete(':id')
  @Roles(Role.ADMIN, Role.ACCOUNT_MANAGER)
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({
    summary: 'Delete a service and all its versions',
    description: '**Required role:** ADMIN',
  })
  @ApiParam({ name: 'id', description: 'Service UUID', example: 'a1b2c3d4-e5f6-7890-abcd-ef1234567890' })
  @ApiResponse({ status: 204, description: 'Service deleted' })
  @ApiResponse({ status: 404, description: 'Service not found' })
  remove(@Param('id') id: string, @CurrentUser() user: JwtPayload) {
    return this.servicesService.remove(id, user);
  }

  @Patch(':id/publish')
  @Roles(Role.ADMIN, Role.ACCOUNT_MANAGER)
  @ApiOperation({
    summary: 'Toggle published status',
    description: '**Required role:** ADMIN — flips published between true and false',
  })
  @ApiParam({ name: 'id', description: 'Service UUID', example: 'a1b2c3d4-e5f6-7890-abcd-ef1234567890' })
  @ApiResponse({ status: 200, description: 'Updated service with new published status', type: Service })
  @ApiResponse({ status: 404, description: 'Service not found' })
  togglePublish(@Param('id') id: string, @CurrentUser() user: JwtPayload) {
    return this.servicesService.togglePublish(id, user);
  }
}
