import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { NotFoundException } from '@nestjs/common';

import { VersionsService } from './versions.service';
import { Version } from '../entities/version.entity';
import { Service } from '../entities/service.entity';
import { JwtPayload } from '../auth/decorators/current-user.decorator';
import { CreateVersionDto } from './dto/create-version.dto';
import { UpdateVersionDto } from './dto/update-version.dto';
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

function makeVersion(overrides: Partial<Version> = {}): Version {
  return {
    id: 'ver-1',
    serviceId: 'svc-1',
    versionNumber: '1.0.0',
    description: 'Initial release',
    apiSchema: null,
    releasedAt: new Date('2024-01-01'),
    createdAt: new Date('2024-01-01'),
    updatedAt: new Date('2024-01-01'),
    service: undefined as any,
    ...overrides,
  };
}

// ── Mock setup ─────────────────────────────────────────────────────────────

describe('VersionsService', () => {
  let service: VersionsService;

  // Mocks the EntityManager passed into transaction callbacks
  const mockEm = {
    create: jest.fn(),
    save: jest.fn(),
    remove: jest.fn(),
    query: jest.fn(),
    update: jest.fn(),
  };

  const mockVersionRepo = {
    findOne: jest.fn(),
    find: jest.fn(),
    manager: {
      transaction: jest.fn().mockImplementation(async (cb: any) => cb(mockEm)),
    },
  };

  const mockServiceRepo = {
    findOne: jest.fn(),
  };

  const mockOrgAccess = {
    resolveOrgId: jest.fn().mockResolvedValue('org-1'),
    isPublicAccess: jest.fn().mockReturnValue(false),
  };

  beforeEach(async () => {
    jest.clearAllMocks();
    mockOrgAccess.resolveOrgId.mockResolvedValue('org-1');
    mockOrgAccess.isPublicAccess.mockReturnValue(false);
    mockVersionRepo.manager.transaction.mockImplementation(async (cb: any) => cb(mockEm));
    // Default syncServiceSummary mocks: count query then latest description query
    mockEm.query
      .mockResolvedValueOnce([{ count: 1 }])
      .mockResolvedValueOnce([{ description: 'Initial release' }]);
    mockEm.update.mockResolvedValue(undefined);

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        VersionsService,
        { provide: getRepositoryToken(Version), useValue: mockVersionRepo },
        { provide: getRepositoryToken(Service), useValue: mockServiceRepo },
        { provide: OrgAccessService, useValue: mockOrgAccess },
      ],
    }).compile();

    service = module.get<VersionsService>(VersionsService);
  });

  // ── findAll ────────────────────────────────────────────────────────────────

  describe('findAll', () => {
    it('throws NotFoundException when service is not found', async () => {
      mockServiceRepo.findOne.mockResolvedValue(null);

      await expect(service.findAll('nonexistent', adminUser)).rejects.toThrow(NotFoundException);
    });

    it('throws NotFoundException for unauthenticated user on unpublished service', async () => {
      mockOrgAccess.isPublicAccess.mockReturnValue(true);
      mockServiceRepo.findOne.mockResolvedValue(makeService({ published: false }));

      await expect(service.findAll('svc-1', null, 'test-org')).rejects.toThrow(NotFoundException);
    });

    it('returns versions for ADMIN on an unpublished service', async () => {
      const versions = [makeVersion()];
      mockServiceRepo.findOne.mockResolvedValue(makeService({ published: false }));
      mockVersionRepo.find.mockResolvedValue(versions);

      const result = await service.findAll('svc-1', adminUser);

      expect(result).toEqual(versions);
      expect(mockVersionRepo.find).toHaveBeenCalledWith({
        where: { serviceId: 'svc-1' },
        order: { releasedAt: 'DESC' },
      });
    });

    it('returns versions for unauthenticated user on a published service', async () => {
      mockOrgAccess.isPublicAccess.mockReturnValue(true);
      const versions = [makeVersion(), makeVersion({ id: 'ver-2', versionNumber: '1.1.0' })];
      mockServiceRepo.findOne.mockResolvedValue(makeService({ published: true }));
      mockVersionRepo.find.mockResolvedValue(versions);

      const result = await service.findAll('svc-1', null, 'test-org');

      expect(result).toEqual(versions);
    });
  });

  // ── findOne ────────────────────────────────────────────────────────────────

  describe('findOne', () => {
    it('throws NotFoundException when version is not found', async () => {
      mockServiceRepo.findOne.mockResolvedValue(makeService());
      mockVersionRepo.findOne.mockResolvedValue(null);

      await expect(service.findOne('svc-1', 'nonexistent-ver', adminUser)).rejects.toThrow(NotFoundException);
    });

    it('returns the version when found', async () => {
      const version = makeVersion();
      mockServiceRepo.findOne.mockResolvedValue(makeService());
      mockVersionRepo.findOne.mockResolvedValue(version);

      const result = await service.findOne('svc-1', 'ver-1', adminUser);

      expect(result).toEqual(version);
      expect(mockVersionRepo.findOne).toHaveBeenCalledWith({
        where: { id: 'ver-1', serviceId: 'svc-1' },
      });
    });

    it('throws NotFoundException for unauthenticated user on unpublished service', async () => {
      mockOrgAccess.isPublicAccess.mockReturnValue(true);
      mockServiceRepo.findOne.mockResolvedValue(makeService({ published: false }));

      await expect(service.findOne('svc-1', 'ver-1', null, 'test-org')).rejects.toThrow(NotFoundException);
    });
  });

  // ── create ─────────────────────────────────────────────────────────────────

  describe('create', () => {
    it('creates and saves a version inside a transaction', async () => {
      const dto: CreateVersionDto = {
        versionNumber: '2.0.0',
        description: 'Major release',
        apiSchema: { openapi: '3.0.0' },
        releasedAt: '2024-06-01T00:00:00.000Z',
      };
      const createdVersion = makeVersion({
        versionNumber: '2.0.0',
        description: 'Major release',
        apiSchema: { openapi: '3.0.0' },
        releasedAt: new Date('2024-06-01T00:00:00.000Z'),
      });

      mockServiceRepo.findOne.mockResolvedValue(makeService());
      mockEm.create.mockReturnValue(createdVersion);
      mockEm.save.mockResolvedValue(createdVersion);

      const result = await service.create('svc-1', dto, adminUser);

      expect(mockVersionRepo.manager.transaction).toHaveBeenCalled();
      expect(mockEm.create).toHaveBeenCalledWith(Version, expect.objectContaining({
        serviceId: 'svc-1',
        versionNumber: '2.0.0',
        description: 'Major release',
      }));
      expect(mockEm.save).toHaveBeenCalledWith(createdVersion);
      expect(result).toEqual(createdVersion);
    });

    it('sets description and apiSchema to null when not provided', async () => {
      const dto: CreateVersionDto = { versionNumber: '1.0.0', releasedAt: '2024-01-01T00:00:00.000Z' };
      const createdVersion = makeVersion({ description: null, apiSchema: null });

      mockServiceRepo.findOne.mockResolvedValue(makeService());
      mockEm.create.mockReturnValue(createdVersion);
      mockEm.save.mockResolvedValue(createdVersion);

      await service.create('svc-1', dto, adminUser);

      expect(mockEm.create).toHaveBeenCalledWith(Version,
        expect.objectContaining({ description: null, apiSchema: null }),
      );
    });

    it('throws NotFoundException when service is not found', async () => {
      mockServiceRepo.findOne.mockResolvedValue(null);
      const dto: CreateVersionDto = { versionNumber: '1.0.0', releasedAt: '2024-01-01T00:00:00.000Z' };

      await expect(service.create('nonexistent', dto, adminUser)).rejects.toThrow(NotFoundException);
    });

    it('syncs service summary after creating a version', async () => {
      const dto: CreateVersionDto = { versionNumber: '1.0.0', releasedAt: '2024-01-01T00:00:00.000Z' };
      mockServiceRepo.findOne.mockResolvedValue(makeService());
      mockEm.create.mockReturnValue(makeVersion());
      mockEm.save.mockResolvedValue(makeVersion());

      await service.create('svc-1', dto, adminUser);

      expect(mockEm.update).toHaveBeenCalledWith(Service, 'svc-1', expect.objectContaining({
        versionCount: expect.any(Number),
      }));
    });
  });

  // ── update ─────────────────────────────────────────────────────────────────

  describe('update', () => {
    it('throws NotFoundException when version is not found', async () => {
      mockServiceRepo.findOne.mockResolvedValue(makeService());
      mockVersionRepo.findOne.mockResolvedValue(null);

      await expect(service.update('svc-1', 'nonexistent-ver', {}, adminUser)).rejects.toThrow(NotFoundException);
    });

    it('updates only the provided fields inside a transaction', async () => {
      const existing = makeVersion({ versionNumber: '1.0.0', description: 'Old desc' });
      const saved = makeVersion({ versionNumber: '1.1.0', description: 'Old desc' });

      mockServiceRepo.findOne.mockResolvedValue(makeService());
      mockVersionRepo.findOne.mockResolvedValue(existing);
      mockEm.save.mockResolvedValue(saved);

      const result = await service.update('svc-1', 'ver-1', { versionNumber: '1.1.0' }, adminUser);

      expect(mockVersionRepo.manager.transaction).toHaveBeenCalled();
      expect(mockEm.save).toHaveBeenCalledWith(expect.objectContaining({
        versionNumber: '1.1.0',
        description: 'Old desc',
      }));
      expect(result.versionNumber).toBe('1.1.0');
    });

    it('syncs service summary after updating a version', async () => {
      mockServiceRepo.findOne.mockResolvedValue(makeService());
      mockVersionRepo.findOne.mockResolvedValue(makeVersion());
      mockEm.save.mockResolvedValue(makeVersion());

      await service.update('svc-1', 'ver-1', {}, adminUser);

      expect(mockEm.update).toHaveBeenCalledWith(Service, 'svc-1', expect.objectContaining({
        versionCount: expect.any(Number),
      }));
    });
  });

  // ── remove ─────────────────────────────────────────────────────────────────

  describe('remove', () => {
    it('throws NotFoundException when version is not found', async () => {
      mockServiceRepo.findOne.mockResolvedValue(makeService());
      mockVersionRepo.findOne.mockResolvedValue(null);

      await expect(service.remove('svc-1', 'nonexistent-ver', adminUser)).rejects.toThrow(NotFoundException);
    });

    it('removes the version inside a transaction', async () => {
      const version = makeVersion();
      mockServiceRepo.findOne.mockResolvedValue(makeService());
      mockVersionRepo.findOne.mockResolvedValue(version);
      mockEm.remove.mockResolvedValue(undefined);

      await service.remove('svc-1', 'ver-1', adminUser);

      expect(mockVersionRepo.manager.transaction).toHaveBeenCalled();
      expect(mockEm.remove).toHaveBeenCalledWith(version);
    });

    it('syncs service summary after removing a version', async () => {
      mockServiceRepo.findOne.mockResolvedValue(makeService());
      mockVersionRepo.findOne.mockResolvedValue(makeVersion());
      mockEm.remove.mockResolvedValue(undefined);

      await service.remove('svc-1', 'ver-1', adminUser);

      expect(mockEm.update).toHaveBeenCalledWith(Service, 'svc-1', expect.objectContaining({
        versionCount: expect.any(Number),
      }));
    });

    it('throws NotFoundException when service is not found', async () => {
      mockServiceRepo.findOne.mockResolvedValue(null);

      await expect(service.remove('nonexistent', 'ver-1', adminUser)).rejects.toThrow(NotFoundException);
    });
  });
});
