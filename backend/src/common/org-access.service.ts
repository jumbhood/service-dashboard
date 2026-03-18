import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Organization } from '../entities/organization.entity';
import { JwtPayload } from '../auth/decorators/current-user.decorator';
import { Role } from '../config/permissions.config';

@Injectable()
export class OrgAccessService {
  constructor(
    @InjectRepository(Organization) private orgRepo: Repository<Organization>,
  ) {}

  async resolveOrgId(user: JwtPayload | null, orgSlug?: string): Promise<string> {
    if (!user || user.role === Role.ACCOUNT_MANAGER) {
      if (!orgSlug) throw new NotFoundException('orgSlug is required');
      const org = await this.orgRepo.findOne({ where: { slug: orgSlug } });
      if (!org) throw new NotFoundException('Organization not found');
      return org.id;
    }
    if (user.role === Role.ADMIN && orgSlug && user.orgSlug !== orgSlug) {
      // Admin visiting a foreign org — resolve by slug, treat as public
      const org = await this.orgRepo.findOne({ where: { slug: orgSlug } });
      if (!org) throw new NotFoundException('Organization not found');
      return org.id;
    }
    return user.organizationId;
  }

  isPublicAccess(user: JwtPayload | null, orgSlug?: string): boolean {
    if (!user || user.role === Role.GUEST || user.role === Role.ACCOUNT_MANAGER) return true;
    if (user.role === Role.ADMIN && orgSlug && user.orgSlug !== orgSlug) return true;
    return false;
  }
}
