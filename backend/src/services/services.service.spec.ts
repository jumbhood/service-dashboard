import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { NotFoundException } from '@nestjs/common';

import { ServicesService } from './services.service';
import { Service } from '../entities/service.entity';
import { JwtPayload } from '../auth/decorators/current-user.decorator';
import { ListServicesDto } from './dto/list-services.dto';
import { CreateServiceDto } from './dto/create-service.dto';
import { UpdateServiceDto } from './dto/update-service.dto';
import { OrgAccessService } from '../common/org-access.service';

// ── Fixtures ───────────────────────────────────────────────────────────────

const adminUser: JwtPayload = {
  sub: 'user-1',
  email: 'admin@test.com',
  role: 'ADMIN',
  organizationId: 'org-1',
  orgSlug: 'test-org',
};

function makeService(overrides: Partial<Service> = {}): Service {
  return {
    id: 'svc-1',
    name: 'Test Service',
    published: true,
    organizationId: 'org-1',
    versionCount: 0,
    latestDescription: null,
    createdAt: new Date('2024-01-01'),
    updatedAt: new Date('2024-01-01'),
    organization: undefined as any,
    versions: [],
    ...overrides,
  };
}

// ── Mock setup ─────────────────────────────────────────────────────────────

describe('ServicesService', () => {
  let service: ServicesService;

  const mockQb: any = {
    where: jest.fn().mockReturnThis(),
    andWhere: jest.fn().mockReturnThis(),
    orderBy: jest.fn().mockReturnThis(),
    skip: jest.fn().mockReturnThis(),
    take: jest.fn().mockReturnThis(),
    getManyAndCount: jest.fn(),
  };

  const mockServiceRepo = {
    createQueryBuilder: jest.fn().mockReturnValue(mockQb),
    findOne: jest.fn(),
    create: jest.fn(),
    save: jest.fn(),
    remove: jest.fn(),
    countBy: jest.fn(),
  };

  const mockOrgAccess = {
    resolveOrgId: jest.fn().mockResolvedValue('org-1'),
    isPublicAccess: jest.fn().mockReturnValue(false),
  };

  beforeEach(async () => {
    jest.clearAllMocks();
    mockServiceRepo.createQueryBuilder.mockReturnValue(mockQb);
    mockQb.where.mockReturnThis();
    mockQb.andWhere.mockReturnThis();
    mockQb.orderBy.mockReturnThis();
    mockQb.skip.mockReturnThis();
    mockQb.take.mockReturnThis();
    mockOrgAccess.resolveOrgId.mockResolvedValue('org-1');
    mockOrgAccess.isPublicAccess.mockReturnValue(false);

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        ServicesService,
        { provide: getRepositoryToken(Service), useValue: mockServiceRepo },
        { provide: OrgAccessService, useValue: mockOrgAccess },
      ],
    }).compile();

    service = module.get<ServicesService>(ServicesService);
  });

  // ── findAll ────────────────────────────────────────────────────────────────

  describe('findAll', () => {
    it('applies published=true filter for unauthenticated users', async () => {
      mockOrgAccess.isPublicAccess.mockReturnValue(true);
      mockQb.getManyAndCount.mockResolvedValue([[], 0]);

      await service.findAll({ orgSlug: 'test-org' }, null);

      expect(mockQb.andWhere).toHaveBeenCalledWith('s.published = true');
    });

    it('does not apply published filter for ADMIN with no filter param', async () => {
      mockQb.getManyAndCount.mockResolvedValue([[], 0]);

      await service.findAll({}, adminUser);

      const calls = mockQb.andWhere.mock.calls.map((c: any) => c[0]);
      expect(calls).not.toContain('s.published = true');
      expect(calls).not.toContain('s.published = false');
    });

    it('applies published=true filter when ADMIN passes published=true', async () => {
      mockQb.getManyAndCount.mockResolvedValue([[], 0]);

      await service.findAll({ published: true }, adminUser);

      expect(mockQb.andWhere).toHaveBeenCalledWith('s.published = true');
    });

    it('applies published=false filter when ADMIN passes published=false', async () => {
      mockQb.getManyAndCount.mockResolvedValue([[], 0]);

      await service.findAll({ published: false }, adminUser);

      expect(mockQb.andWhere).toHaveBeenCalledWith('s.published = false');
    });

    it('returns { data, meta } with correct shape', async () => {
      const svc = makeService({ latestDescription: 'A description', versionCount: 3 });
      mockQb.getManyAndCount.mockResolvedValue([[svc], 1]);

      const result = await service.findAll({ page: 1, limit: 12 }, adminUser);

      expect(result.data).toEqual([svc]);
      expect(result.meta).toEqual({ total: 1, page: 1, limit: 12, totalPages: 1 });
    });

    it('computes totalPages correctly', async () => {
      mockQb.getManyAndCount.mockResolvedValue([[], 25]);

      const result = await service.findAll({ page: 1, limit: 12 }, adminUser);

      expect(result.meta.totalPages).toBe(3); // ceil(25/12) = 3
    });
  });

  // ── findOne ────────────────────────────────────────────────────────────────

  describe('findOne', () => {
    it('throws NotFoundException when service is not found', async () => {
      mockServiceRepo.findOne.mockResolvedValue(null);

      await expect(service.findOne('nonexistent', adminUser)).rejects.toThrow(NotFoundException);
    });

    it('throws NotFoundException for unauthenticated user on unpublished service', async () => {
      mockOrgAccess.isPublicAccess.mockReturnValue(true);
      mockServiceRepo.findOne.mockResolvedValue(makeService({ published: false }));

      await expect(service.findOne('svc-1', null, 'test-org')).rejects.toThrow(NotFoundException);
    });

    it('returns the service for unauthenticated user on a published service', async () => {
      mockOrgAccess.isPublicAccess.mockReturnValue(true);
      const published = makeService({ published: true });
      mockServiceRepo.findOne.mockResolvedValue(published);

      const result = await service.findOne('svc-1', null, 'test-org');

      expect(result).toEqual(published);
    });

    it('returns an unpublished service for ADMIN', async () => {
      const unpublished = makeService({ published: false });
      mockServiceRepo.findOne.mockResolvedValue(unpublished);

      const result = await service.findOne('svc-1', adminUser);

      expect(result).toEqual(unpublished);
    });
  });

  // ── create ─────────────────────────────────────────────────────────────────

  describe('create', () => {
    it('creates service with published=false and saves it', async () => {
      const dto: CreateServiceDto = { name: 'New Service' };
      const createdEntity = makeService({ published: false, name: 'New Service' });
      mockServiceRepo.create.mockReturnValue(createdEntity);
      mockServiceRepo.save.mockResolvedValue(createdEntity);

      const result = await service.create(dto, adminUser);

      expect(mockServiceRepo.create).toHaveBeenCalledWith({
        name: 'New Service',
        published: false,
        organizationId: 'org-1',
      });
      expect(mockServiceRepo.save).toHaveBeenCalledWith(createdEntity);
      expect(result.published).toBe(false);
    });
  });

  // ── update ─────────────────────────────────────────────────────────────────

  describe('update', () => {
    it('throws NotFoundException when service is not found', async () => {
      mockServiceRepo.findOne.mockResolvedValue(null);
      const dto: UpdateServiceDto = { name: 'Updated' };

      await expect(service.update('nonexistent', dto, adminUser)).rejects.toThrow(NotFoundException);
    });

    it('updates name and saves the service', async () => {
      const existing = makeService({ name: 'Old Name' });
      const updated = makeService({ name: 'New Name' });
      mockServiceRepo.findOne.mockResolvedValue(existing);
      mockServiceRepo.save.mockResolvedValue(updated);

      const result = await service.update('svc-1', { name: 'New Name' }, adminUser);

      expect(mockServiceRepo.save).toHaveBeenCalledWith(expect.objectContaining({ name: 'New Name' }));
      expect(result.name).toBe('New Name');
    });
  });

  // ── remove ─────────────────────────────────────────────────────────────────

  describe('remove', () => {
    it('throws NotFoundException when service is not found', async () => {
      mockServiceRepo.findOne.mockResolvedValue(null);

      await expect(service.remove('nonexistent', adminUser)).rejects.toThrow(NotFoundException);
    });

    it('calls serviceRepo.remove with the found service', async () => {
      const existing = makeService();
      mockServiceRepo.findOne.mockResolvedValue(existing);
      mockServiceRepo.remove.mockResolvedValue(undefined);

      await service.remove('svc-1', adminUser);

      expect(mockServiceRepo.remove).toHaveBeenCalledWith(existing);
    });
  });

  // ── togglePublish ──────────────────────────────────────────────────────────

  describe('togglePublish', () => {
    it('flips published from false to true', async () => {
      const unpublished = makeService({ published: false });
      mockServiceRepo.findOne.mockResolvedValue(unpublished);
      mockServiceRepo.save.mockResolvedValue({ ...unpublished, published: true });

      const result = await service.togglePublish('svc-1', adminUser);

      expect(mockServiceRepo.save).toHaveBeenCalledWith(expect.objectContaining({ published: true }));
      expect(result.published).toBe(true);
    });

    it('flips published from true to false', async () => {
      const published = makeService({ published: true });
      mockServiceRepo.findOne.mockResolvedValue(published);
      mockServiceRepo.save.mockResolvedValue({ ...published, published: false });

      const result = await service.togglePublish('svc-1', adminUser);

      expect(result.published).toBe(false);
    });

    it('throws NotFoundException when service is not found', async () => {
      mockServiceRepo.findOne.mockResolvedValue(null);

      await expect(service.togglePublish('nonexistent', adminUser)).rejects.toThrow(NotFoundException);
    });
  });

  // ── getStats ───────────────────────────────────────────────────────────────

  describe('getStats', () => {
    it('returns total, published, unpublished counts', async () => {
      mockServiceRepo.countBy
        .mockResolvedValueOnce(17)  // total
        .mockResolvedValueOnce(15); // published

      const result = await service.getStats(adminUser);

      expect(result).toEqual({ total: 17, published: 15, unpublished: 2 });
    });

    it('queries using the user organizationId', async () => {
      mockServiceRepo.countBy.mockResolvedValue(0);

      await service.getStats(adminUser);

      expect(mockServiceRepo.countBy).toHaveBeenCalledWith(
        expect.objectContaining({ organizationId: adminUser.organizationId }),
      );
    });
  });
});
