import { ForbiddenException, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { Test, TestingModule } from '@nestjs/testing';
import * as bcrypt from 'bcrypt';
import { PrismaService } from '../prisma/prisma.service';
import { AuthService } from './auth.service';

describe('AuthService', () => {
  let service: AuthService;
  let passwordHash: string;
  let refreshHash: string;

  const prismaMock = {
    user: {
      findUnique: jest.fn(),
      update: jest.fn(),
      updateMany: jest.fn(),
    },
  };

  const jwtServiceMock = {
    signAsync: jest.fn(),
  };

  const configServiceMock = {
    get: jest.fn((key: string) => {
      if (key === 'JWT_ACCESS_SECRET') return 'test-access-secret';
      if (key === 'JWT_REFRESH_SECRET') return 'test-refresh-secret';
      return undefined;
    }),
  };

  const buildUser = (overrides: Record<string, unknown> = {}) => ({
    id: 'user-1',
    name: 'Admin',
    email: 'admin@b2b.com',
    password: passwordHash,
    refreshToken: refreshHash,
    isSuperAdmin: false,
    isActive: true,
    roleId: 'role_admin_restaurant',
    tenantId: 'tenant-1',
    role: {
      id: 'role_admin_restaurant',
      name: 'adminRestaurant',
      rolePermissions: [
        { permission: { code: 'users:read' } },
        { permission: { code: 'users:manage' } },
      ],
    },
    tenant: {
      id: 'tenant-1',
      name: 'Bar Central',
      slug: 'bar-central',
      status: 'ACTIVE',
      membership: {
        id: 'mem-1',
        name: 'Pro',
        maxUsers: 10,
        hasKitchen: true,
        hasInventory: true,
      },
    },
    ...overrides,
  });

  beforeAll(async () => {
    passwordHash = await bcrypt.hash('secret123', 4);
    refreshHash = await bcrypt.hash('valid-refresh-token', 4);
  });

  beforeEach(async () => {
    jest.clearAllMocks();

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AuthService,
        { provide: PrismaService, useValue: prismaMock },
        { provide: JwtService, useValue: jwtServiceMock },
        { provide: ConfigService, useValue: configServiceMock },
      ],
    }).compile();

    service = module.get<AuthService>(AuthService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  it('returns sanitized user with flattened permissions on login', async () => {
    prismaMock.user.findUnique.mockResolvedValue(buildUser());
    jwtServiceMock.signAsync
      .mockResolvedValueOnce('access-token')
      .mockResolvedValueOnce('refresh-token');
    prismaMock.user.update.mockResolvedValue({});

    const result = await service.login({
      email: 'admin@b2b.com',
      password: 'secret123',
    });

    expect(result.tokens).toEqual({
      accessToken: 'access-token',
      refreshToken: 'refresh-token',
    });
    expect(result.user).not.toHaveProperty('password');
    expect(result.user).not.toHaveProperty('refreshToken');
    expect(result.user.role).toEqual({
      id: 'role_admin_restaurant',
      name: 'adminRestaurant',
    });
    expect(result.user.permissions).toEqual(['users:read', 'users:manage']);
    expect(jwtServiceMock.signAsync).toHaveBeenCalledWith(
      expect.objectContaining({
        sub: 'user-1',
        role: 'adminRestaurant',
        isSuperAdmin: false,
        tenantId: 'tenant-1',
      }),
      expect.objectContaining({ secret: 'test-access-secret' }),
    );
  });

  it('rejects login when tenant is suspended', async () => {
    prismaMock.user.findUnique.mockResolvedValue(
      buildUser({
        tenant: {
          id: 'tenant-1',
          name: 'Bar Central',
          slug: 'bar-central',
          status: 'SUSPENDED',
          membership: {
            id: 'mem-1',
            name: 'Pro',
            maxUsers: 10,
            hasKitchen: true,
            hasInventory: true,
          },
        },
      }),
    );

    await expect(
      service.login({ email: 'admin@b2b.com', password: 'secret123' }),
    ).rejects.toThrow(ForbiddenException);
  });

  it('rejects refreshToken when user is inactive', async () => {
    prismaMock.user.findUnique.mockResolvedValue(
      buildUser({ isActive: false }),
    );

    await expect(
      service.refreshToken('user-1', 'valid-refresh-token'),
    ).rejects.toThrow(UnauthorizedException);
  });

  it('rotates tokens when refreshToken is valid and tenant is active', async () => {
    prismaMock.user.findUnique.mockResolvedValue(buildUser());
    jwtServiceMock.signAsync
      .mockResolvedValueOnce('new-access')
      .mockResolvedValueOnce('new-refresh');
    prismaMock.user.update.mockResolvedValue({});

    const result = await service.refreshToken('user-1', 'valid-refresh-token');

    expect(result).toEqual({
      accessToken: 'new-access',
      refreshToken: 'new-refresh',
    });
    expect(prismaMock.user.update).toHaveBeenCalled();
  });

  it('clears refreshToken on logout', async () => {
    prismaMock.user.updateMany.mockResolvedValue({ count: 1 });

    await service.logout('user-1');

    expect(prismaMock.user.updateMany).toHaveBeenCalledWith({
      where: {
        id: 'user-1',
        refreshToken: { not: null },
      },
      data: { refreshToken: null },
    });
  });
});
