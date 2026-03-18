import {
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Service } from '../entities/service.entity';
import { JwtPayload } from '../auth/decorators/current-user.decorator';
import { CreateServiceDto } from './dto/create-service.dto';
import { UpdateServiceDto } from './dto/update-service.dto';
import { ListServicesDto, SortField, SortOrder } from './dto/list-services.dto';
import { OrgAccessService } from '../common/org-access.service';

@Injectable()
export class ServicesService {
  constructor(
    @InjectRepository(Service) private serviceRepo: Repository<Service>,
    private orgAccess: OrgAccessService,
  ) {}

  async findAll(dto: ListServicesDto, user: JwtPayload | null) {
    const {
      search,
      sort = SortField.CREATED_AT,
      order = SortOrder.DESC,
      page = 1,
      limit = 12,
    } = dto;

    const orgId = await this.orgAccess.resolveOrgId(user, dto.orgSlug);
    const isGuest = this.orgAccess.isPublicAccess(user, dto.orgSlug);
    const offset = (page - 1) * limit;

    const qb = this.serviceRepo.createQueryBuilder('s')
      .where('s.organizationId = :orgId', { orgId });

    // Published filter
    if (isGuest || dto.published === true) {
      qb.andWhere('s.published = true');
    } else if (dto.published === false) {
      qb.andWhere('s.published = false');
    }

    // Search — substring match + fuzzy similarity on cached columns
    if (search) {
      qb.andWhere(
        `(s.name ILIKE :pattern
          OR s."latestDescription" ILIKE :pattern
          OR similarity(s.name, :term) > 0.3
          OR similarity(s."latestDescription", :term) > 0.3)`,
        { pattern: `%${search}%`, term: search },
      );
    }

    // Sorting
    if (sort === SortField.NAME) {
      qb.orderBy('s.name', order.toUpperCase() as 'ASC' | 'DESC');
    } else if (sort === SortField.VERSION_COUNT) {
      qb.orderBy('s.versionCount', order.toUpperCase() as 'ASC' | 'DESC');
    } else {
      qb.orderBy('s.createdAt', order.toUpperCase() as 'ASC' | 'DESC');
    }

    const [data, total] = await qb.skip(offset).take(limit).getManyAndCount();

    return {
      data,
      meta: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  async findOne(id: string, user: JwtPayload | null, orgSlug?: string): Promise<Service> {
    const orgId = await this.orgAccess.resolveOrgId(user, orgSlug);
    const service = await this.serviceRepo.findOne({
      where: { id, organizationId: orgId },
    });
    if (!service) throw new NotFoundException('Service not found');
    if (this.orgAccess.isPublicAccess(user, orgSlug) && !service.published) {
      throw new NotFoundException('Service not found');
    }
    return service;
  }

  async create(dto: CreateServiceDto, user: JwtPayload): Promise<Service> {
    const service = this.serviceRepo.create({
      name: dto.name,
      published: false,
      organizationId: user.organizationId,
    });
    return this.serviceRepo.save(service);
  }

  async update(id: string, dto: UpdateServiceDto, user: JwtPayload): Promise<Service> {
    const service = await this.findOneOwned(id, user);
    service.name = dto.name;
    return this.serviceRepo.save(service);
  }

  async remove(id: string, user: JwtPayload): Promise<void> {
    const service = await this.findOneOwned(id, user);
    await this.serviceRepo.remove(service);
  }

  async togglePublish(id: string, user: JwtPayload): Promise<Service> {
    const service = await this.findOneOwned(id, user);
    service.published = !service.published;
    return this.serviceRepo.save(service);
  }

  async getStats(user: JwtPayload | null, orgSlug?: string): Promise<{ total: number; published: number; unpublished: number }> {
    const orgId = await this.orgAccess.resolveOrgId(user, orgSlug);
    const [total, published] = await Promise.all([
      this.serviceRepo.countBy({ organizationId: orgId }),
      this.serviceRepo.countBy({ organizationId: orgId, published: true }),
    ]);
    return { total, published, unpublished: total - published };
  }

  // Returns service only if it belongs to the user's org (for mutations)
  private async findOneOwned(id: string, user: JwtPayload): Promise<Service> {
    const service = await this.serviceRepo.findOne({
      where: { id, organizationId: user.organizationId },
    });
    if (!service) throw new NotFoundException('Service not found');
    return service;
  }
}
