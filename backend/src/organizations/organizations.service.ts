import {
  Injectable,
  ConflictException,
  ForbiddenException,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import * as bcrypt from 'bcrypt';
import { Organization } from '../entities/organization.entity';
import { User, UserRole } from '../entities/user.entity';
import { CreateOrganizationDto } from './dto/create-organization.dto';
import { CreateOrgUserDto } from './dto/create-org-user.dto';
import { JwtPayload } from '../auth/decorators/current-user.decorator';
import { Role } from '../config/permissions.config';

@Injectable()
export class OrganizationsService {
  constructor(
    @InjectRepository(Organization) private orgRepo: Repository<Organization>,
    @InjectRepository(User) private userRepo: Repository<User>,
  ) {}

  async findAll(): Promise<Organization[]> {
    return this.orgRepo.find({ order: { createdAt: 'DESC' } });
  }

  async findOne(id: string): Promise<Organization> {
    const org = await this.orgRepo.findOne({ where: { id } });
    if (!org) throw new NotFoundException('Organization not found');
    return org;
  }

  async findBySlug(slug: string): Promise<{ id: string; name: string; slug: string }> {
    const org = await this.orgRepo.findOne({ where: { slug } });
    if (!org) throw new NotFoundException('Organization not found');
    return { id: org.id, name: org.name, slug: org.slug };
  }

  async create(dto: CreateOrganizationDto): Promise<Organization> {
    const exists = await this.orgRepo.findOne({ where: { slug: dto.slug } });
    if (exists) throw new ConflictException('Slug already in use');

    const org = this.orgRepo.create(dto);
    return this.orgRepo.save(org);
  }

  async findUsers(orgId: string): Promise<User[]> {
    await this.findOne(orgId);
    return this.userRepo.find({
      where: { organizationId: orgId },
      order: { createdAt: 'ASC' },
    });
  }

  async createUser(orgId: string, dto: CreateOrgUserDto, currentUser: JwtPayload): Promise<User> {
    await this.findOne(orgId);
    this.assertOrgAccess(currentUser, orgId);

    const normalizedEmail = dto.email.toLowerCase();
    const exists = await this.userRepo.findOne({ where: { email: normalizedEmail } });
    if (exists) throw new ConflictException('Email already in use');

    const user = this.userRepo.create({
      email: normalizedEmail,
      passwordHash: await bcrypt.hash(dto.password, 10),
      role: UserRole.ADMIN,
      organizationId: orgId,
    });
    return this.userRepo.save(user);
  }

  async updateUser(
    orgId: string,
    userId: string,
    dto: Partial<CreateOrgUserDto>,
    currentUser: JwtPayload,
  ): Promise<User> {
    this.assertOrgAccess(currentUser, orgId);

    const user = await this.userRepo.findOne({
      where: { id: userId, organizationId: orgId },
    });
    if (!user) throw new NotFoundException('User not found');

    if (dto.password) {
      user.passwordHash = await bcrypt.hash(dto.password, 10);
    }
    return this.userRepo.save(user);
  }

  async removeUser(orgId: string, userId: string, currentUser: JwtPayload): Promise<void> {
    this.assertOrgAccess(currentUser, orgId);

    const user = await this.userRepo.findOne({
      where: { id: userId, organizationId: orgId },
    });
    if (!user) throw new NotFoundException('User not found');
    await this.userRepo.remove(user);
  }

  /** ADMIN may only manage their own org; ACCOUNT_MANAGER may manage any. */
  private assertOrgAccess(currentUser: JwtPayload, orgId: string): void {
    if (currentUser.role === Role.ADMIN && currentUser.organizationId !== orgId) {
      throw new ForbiddenException('Admins can only manage users within their own organization');
    }
  }
}
