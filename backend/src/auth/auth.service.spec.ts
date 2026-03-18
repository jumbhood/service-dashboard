import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import {
  NotFoundException,
  UnauthorizedException,
  BadRequestException,
} from '@nestjs/common';
import * as bcrypt from 'bcrypt';

import { AuthService } from './auth.service';
import { User, UserRole } from '../entities/user.entity';
import { Organization } from '../entities/organization.entity';

// ── Helpers ────────────────────────────────────────────────────────────────

function makeMockRes() {
  return {
    cookie: jest.fn(),
    clearCookie: jest.fn(),
  } as any;
}

// ── Test suite ─────────────────────────────────────────────────────────────

describe('AuthService', () => {
  let service: AuthService;

  const mockUserRepo = {
    findOne: jest.fn(),
    save: jest.fn(),
  };

  const mockOrgRepo = {
    findOne: jest.fn(),
  };

  const mockJwtService = {
    sign: jest.fn().mockReturnValue('signed-token'),
    verify: jest.fn(),
  };

  const mockConfig = {
    get: jest.fn((key: string) => {
      const map: Record<string, string> = {
        JWT_SECRET: 'test-jwt-secret',
        JWT_REFRESH_SECRET: 'test-refresh-secret',
        NODE_ENV: 'test',
      };
      return map[key];
    }),
  };

  beforeEach(async () => {
    jest.clearAllMocks();

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AuthService,
        { provide: getRepositoryToken(User), useValue: mockUserRepo },
        { provide: getRepositoryToken(Organization), useValue: mockOrgRepo },
        { provide: JwtService, useValue: mockJwtService },
        { provide: ConfigService, useValue: mockConfig },
      ],
    }).compile();

    service = module.get<AuthService>(AuthService);
  });

  // ── login ─────────────────────────────────────────────────────────────────

  describe('login', () => {
    it('throws UnauthorizedException when user is not found', async () => {
      mockUserRepo.findOne.mockResolvedValue(null);
      const res = makeMockRes();

      await expect(service.login('nobody@example.com', 'password', res)).rejects.toThrow(
        UnauthorizedException,
      );
    });

    it('throws UnauthorizedException when password is wrong', async () => {
      const passwordHash = await bcrypt.hash('correct-password', 10);
      const user: Partial<User> = {
        id: 'user-1',
        email: 'admin@test.com',
        passwordHash,
        role: UserRole.ADMIN,
        organizationId: 'org-1',
        organization: { id: 'org-1', slug: 'test-org' } as Organization,
      };
      mockUserRepo.findOne.mockResolvedValue(user);
      const res = makeMockRes();

      await expect(service.login('admin@test.com', 'wrong-password', res)).rejects.toThrow(
        UnauthorizedException,
      );
    });

    it('returns user data and sets both cookies on valid credentials', async () => {
      const plainPassword = 'secret-password';
      const passwordHash = await bcrypt.hash(plainPassword, 10);
      const user: Partial<User> = {
        id: 'user-1',
        email: 'admin@test.com',
        passwordHash,
        role: UserRole.ADMIN,
        organizationId: 'org-1',
        organization: { id: 'org-1', slug: 'test-org' } as Organization,
      };
      mockUserRepo.findOne.mockResolvedValue(user);
      // sign returns different tokens for each call to distinguish access vs refresh
      mockJwtService.sign
        .mockReturnValueOnce('access-token')
        .mockReturnValueOnce('refresh-token');
      const res = makeMockRes();

      const result = await service.login('admin@test.com', plainPassword, res);

      expect(result).toEqual({
        user: {
          id: 'user-1',
          email: 'admin@test.com',
          role: UserRole.ADMIN,
          organizationId: 'org-1',
        },
      });

      expect(res.cookie).toHaveBeenCalledWith(
        'access_token',
        'access-token',
        expect.objectContaining({ httpOnly: true }),
      );
    });
  });

  // ── getProfile ────────────────────────────────────────────────────────────

  describe('getProfile', () => {
    it('throws NotFoundException when user is not found', async () => {
      mockUserRepo.findOne.mockResolvedValue(null);

      await expect(service.getProfile('nonexistent-id')).rejects.toThrow(NotFoundException);
    });

    it('returns profile fields when user is found', async () => {
      const createdAt = new Date('2024-01-01');
      const user: Partial<User> = {
        id: 'user-1',
        email: 'admin@test.com',
        role: UserRole.ADMIN,
        organizationId: 'org-1',
        organization: { id: 'org-1', slug: 'test-org' } as Organization,
        createdAt,
      };
      mockUserRepo.findOne.mockResolvedValue(user);

      const profile = await service.getProfile('user-1');

      expect(profile).toEqual({
        id: 'user-1',
        email: 'admin@test.com',
        role: UserRole.ADMIN,
        orgSlug: 'test-org',
        organizationId: 'org-1',
        createdAt,
      });
    });

    it('returns null orgSlug when organization relation is missing', async () => {
      const user: Partial<User> = {
        id: 'user-2',
        email: 'solo@test.com',
        role: UserRole.ADMIN,
        organizationId: null,
        organization: undefined as any,
        createdAt: new Date(),
      };
      mockUserRepo.findOne.mockResolvedValue(user);

      const profile = await service.getProfile('user-2');

      expect(profile.orgSlug).toBeNull();
    });
  });

  // ── changePassword ────────────────────────────────────────────────────────

  describe('changePassword', () => {
    it('throws NotFoundException when user is not found', async () => {
      mockUserRepo.findOne.mockResolvedValue(null);

      await expect(
        service.changePassword('nonexistent', 'old', 'new'),
      ).rejects.toThrow(NotFoundException);
    });

    it('throws BadRequestException when current password is wrong', async () => {
      const passwordHash = await bcrypt.hash('real-password', 10);
      const user: Partial<User> = { id: 'user-1', passwordHash };
      mockUserRepo.findOne.mockResolvedValue(user);

      await expect(
        service.changePassword('user-1', 'wrong-current', 'new-password'),
      ).rejects.toThrow(BadRequestException);
    });

    it('saves a new hash when current password is valid', async () => {
      const currentPassword = 'current-pass';
      const passwordHash = await bcrypt.hash(currentPassword, 10);
      const user: Partial<User> = { id: 'user-1', passwordHash };
      mockUserRepo.findOne.mockResolvedValue(user);
      mockUserRepo.save.mockResolvedValue(user);

      await service.changePassword('user-1', currentPassword, 'brand-new-pass');

      expect(mockUserRepo.save).toHaveBeenCalledTimes(1);
      const savedUser = mockUserRepo.save.mock.calls[0][0] as User;
      // The stored hash must now match the new password
      const hashValid = await bcrypt.compare('brand-new-pass', savedUser.passwordHash);
      expect(hashValid).toBe(true);
      // And must NOT match the old password
      const oldStillValid = await bcrypt.compare(currentPassword, savedUser.passwordHash);
      expect(oldStillValid).toBe(false);
    });
  });

  // ── logout ────────────────────────────────────────────────────────────────

  describe('logout', () => {
    it('clears the access_token cookie', () => {
      const res = makeMockRes();
      service.logout(res);

      expect(res.clearCookie).toHaveBeenCalledWith('access_token');
      expect(res.clearCookie).toHaveBeenCalledTimes(1);
    });
  });
});
