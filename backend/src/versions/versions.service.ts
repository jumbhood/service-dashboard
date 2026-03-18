import {
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Version } from '../entities/version.entity';
import { Service } from '../entities/service.entity';
import { JwtPayload } from '../auth/decorators/current-user.decorator';
import { CreateVersionDto } from './dto/create-version.dto';
import { UpdateVersionDto } from './dto/update-version.dto';
import { OrgAccessService } from '../common/org-access.service';

@Injectable()
export class VersionsService {
  constructor(
    @InjectRepository(Version) private versionRepo: Repository<Version>,
    @InjectRepository(Service) private serviceRepo: Repository<Service>,
    private orgAccess: OrgAccessService,
  ) {}

  async findAll(serviceId: string, user: JwtPayload | null, orgSlug?: string): Promise<Version[]> {
    await this.resolveService(serviceId, user, orgSlug);

    return this.versionRepo.find({
      where: { serviceId },
      order: { releasedAt: 'DESC' },
    });
  }

  async findOne(serviceId: string, versionId: string, user: JwtPayload | null, orgSlug?: string): Promise<Version> {
    await this.resolveService(serviceId, user, orgSlug);

    const version = await this.versionRepo.findOne({
      where: { id: versionId, serviceId },
    });
    if (!version) throw new NotFoundException('Version not found');
    return version;
  }

  async create(
    serviceId: string,
    dto: CreateVersionDto,
    user: JwtPayload,
  ): Promise<Version> {
    await this.resolveService(serviceId, user);

    return this.versionRepo.manager.transaction(async (em) => {
      const version = em.create(Version, {
        serviceId,
        versionNumber: dto.versionNumber,
        description: dto.description ?? null,
        apiSchema: dto.apiSchema ?? null,
        releasedAt: new Date(dto.releasedAt),
      });
      const saved = await em.save(version);
      await this.syncServiceSummary(serviceId, em);
      return saved;
    });
  }

  async update(
    serviceId: string,
    versionId: string,
    dto: UpdateVersionDto,
    user: JwtPayload,
  ): Promise<Version> {
    const version = await this.findOne(serviceId, versionId, user);

    return this.versionRepo.manager.transaction(async (em) => {
      if (dto.versionNumber !== undefined) version.versionNumber = dto.versionNumber;
      if (dto.description !== undefined) version.description = dto.description;
      if (dto.apiSchema !== undefined) version.apiSchema = dto.apiSchema;
      if (dto.releasedAt !== undefined) version.releasedAt = new Date(dto.releasedAt);

      const saved = await em.save(version);
      await this.syncServiceSummary(serviceId, em);
      return saved;
    });
  }

  async remove(serviceId: string, versionId: string, user: JwtPayload): Promise<void> {
    const version = await this.findOne(serviceId, versionId, user);

    await this.versionRepo.manager.transaction(async (em) => {
      await em.remove(version);
      await this.syncServiceSummary(serviceId, em);
    });
  }

  // Recomputes versionCount and latestDescription on the service row.
  // Must be called inside a transaction so reads and writes are atomic.
  private async syncServiceSummary(serviceId: string, em: any): Promise<void> {
    const [{ count }] = await em.query(
      `SELECT COUNT(*)::int AS count FROM versions WHERE "serviceId" = $1`,
      [serviceId],
    );
    const [latest] = await em.query(
      `SELECT description FROM versions WHERE "serviceId" = $1 ORDER BY "releasedAt" DESC LIMIT 1`,
      [serviceId],
    );
    await em.update(Service, serviceId, {
      versionCount: count,
      latestDescription: latest?.description ?? null,
    });
  }

  // Resolves service, enforces org scope and published check for guests/AM
  private async resolveService(serviceId: string, user: JwtPayload | null, orgSlug?: string): Promise<Service> {
    const orgId = await this.orgAccess.resolveOrgId(user, orgSlug);
    const service = await this.serviceRepo.findOne({
      where: { id: serviceId, organizationId: orgId },
    });
    if (!service) throw new NotFoundException('Service not found');
    if (this.orgAccess.isPublicAccess(user, orgSlug) && !service.published) {
      throw new NotFoundException('Service not found');
    }
    return service;
  }
}
