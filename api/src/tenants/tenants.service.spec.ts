import {
  BadRequestException,
  ConflictException,
  NotFoundException,
} from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { PermissionScope, TenantStatus } from '@prisma/client';
import { ROLE_TEMPLATE_KEYS } from '../common/constants/roles.constants';
import { PrismaService } from '../prisma/prisma.service';
import { TenantsService } from './tenants.service';

describe('TenantsService', () => {
  let service: TenantsService;

  const txMock = {
    tenant: {
      create: jest.fn(),
      findUniqueOrThrow: jest.fn(),
    },
    role: {
      create: jest.fn(),
    },
    user: {
      create: jest.fn(),
    },
  };

  const prismaMock = {
    membership: { findUnique: jest.fn() },
    tenant: {
      findMany: jest.fn(),
      findUnique: jest.fn(),
      findFirst: jest.fn(),
      update: jest.fn(),
    },
    user: {
      findUnique: jest.fn(),
      count: jest.fn(),
    },
    role: {
      findMany: jest.fn(),
    },
    $transaction: jest.fn((cb: (tx: typeof txMock) => Promise<unknown>) =>
      cb(txMock),
    ),
  };

  const now = new Date('2026-12-22T12:00:00Z');

  const buildTenantRecord = (overrides: Record<string, unknown> = {}) => ({
    id: 'tenant-1',
    name: 'Bar El Mirador',
    email: 'contacto@mirador.com',
    slug: 'bar-el-mirador',
    taxId: 'B12345678',
    phone: '600111222',
    address: 'Calle Mayor 10',
    status: TenantStatus.ACTIVE,
    membershipId: 'mem-pro',
    createdAt: now,
    updatedAt: now,
    membership: {
      id: 'mem-pro',
      name: 'Profesional',
      price: '59.00',
      maxUsers: 20,
      hasKitchen: true,
      hasInventory: true,
      isActive: true,
    },
    _count: {
      users: 3,
      roles: 3,
    },
    ...overrides,
  });

  beforeEach(async () => {
    jest.clearAllMocks();

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        TenantsService,
        { provide: PrismaService, useValue: prismaMock },
      ],
    }).compile();

    service = module.get<TenantsService>(TenantsService);
  });

  it('creates tenant, clones role templates, and creates admin user atomically', async () => {
    prismaMock.membership.findUnique.mockResolvedValue({
      id: 'mem-pro',
      name: 'Profesional',
      maxUsers: 20,
      isActive: true,
    });
    prismaMock.tenant.findFirst.mockResolvedValue(null);
    prismaMock.user.findUnique.mockResolvedValue(null);
    prismaMock.role.findMany.mockResolvedValue([
      {
        id: 'tpl-1',
        name: 'adminRestaurant',
        description: 'Admin bar',
        scope: PermissionScope.TENANT,
        isSystem: true,
        templateKey: ROLE_TEMPLATE_KEYS.ADMIN_RESTAURANT,
        rolePermissions: [{ permissionId: 'perm-1' }],
      },
      {
        id: 'tpl-2',
        name: 'waiter',
        description: 'Camarero',
        scope: PermissionScope.TENANT,
        isSystem: false,
        templateKey: ROLE_TEMPLATE_KEYS.WAITER,
        rolePermissions: [{ permissionId: 'perm-2' }],
      },
    ]);

    txMock.tenant.create.mockResolvedValue({ id: 'tenant-1' });
    txMock.role.create
      .mockResolvedValueOnce({ id: 'cloned-admin-role' })
      .mockResolvedValueOnce({ id: 'cloned-waiter-role' });
    txMock.user.create.mockResolvedValue({
      id: 'user-admin-1',
      name: 'Carlos',
      email: 'carlos@mirador.com',
      roleId: 'cloned-admin-role',
    });
    txMock.tenant.findUniqueOrThrow.mockResolvedValue(buildTenantRecord());

    const result = await service.createOnboarding({
      name: 'Bar El Mirador',
      email: 'contacto@mirador.com',
      taxId: 'B12345678',
      membershipId: 'mem-pro',
      adminName: 'Carlos',
      adminEmail: 'carlos@mirador.com',
      adminPassword: 'password123',
    });

    expect(result.tenant.slug).toBe('bar-el-mirador');
    expect(result.tenant.membership.price).toBe(59);
    expect(result.adminUser.roleId).toBe('cloned-admin-role');
    expect(txMock.role.create).toHaveBeenCalledTimes(2);
    expect(txMock.user.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          tenantId: 'tenant-1',
          roleId: 'cloned-admin-role',
          isSuperAdmin: false,
        }),
      }),
    );
  });

  it('rejects onboarding when selected membership is inactive', async () => {
    prismaMock.membership.findUnique.mockResolvedValue({
      id: 'mem-old',
      name: 'Antiguo',
      maxUsers: 5,
      isActive: false,
    });

    await expect(
      service.createOnboarding({
        name: 'Bar Prueba',
        email: 'bar@prueba.com',
        taxId: 'B000',
        membershipId: 'mem-old',
        adminName: 'Ana',
        adminEmail: 'ana@prueba.com',
        adminPassword: 'password123',
      }),
    ).rejects.toThrow(BadRequestException);
  });

  it('prevents downgrading membership below current active users count', async () => {
    prismaMock.tenant.findUnique.mockResolvedValue(buildTenantRecord());
    prismaMock.membership.findUnique.mockResolvedValue({
      id: 'mem-basic',
      name: 'Básico',
      maxUsers: 5,
      isActive: true,
    });
    prismaMock.user.count.mockResolvedValue(8);

    await expect(
      service.update('tenant-1', { membershipId: 'mem-basic' }),
    ).rejects.toThrow(ConflictException);
  });

  it('throws NotFoundException when tenant does not exist', async () => {
    prismaMock.tenant.findUnique.mockResolvedValue(null);

    await expect(service.findOne('missing-id')).rejects.toThrow(
      NotFoundException,
    );
  });
});
