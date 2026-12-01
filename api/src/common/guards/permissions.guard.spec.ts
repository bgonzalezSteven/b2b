import { ExecutionContext, ForbiddenException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { MembershipFeature } from '@prisma/client';
import { PERMISSIONS } from '../constants/permissions.constants';
import { PrismaService } from '../../prisma/prisma.service';
import { PermissionsGuard } from './permissions.guard';

describe('PermissionsGuard', () => {
  let reflector: Reflector;
  let guard: PermissionsGuard;

  const prismaMock = {
    user: {
      findUnique: jest.fn(),
    },
  };

  const createContext = (user?: Record<string, unknown>): ExecutionContext =>
    ({
      getHandler: () => ({}),
      getClass: () => ({}),
      switchToHttp: () => ({
        getRequest: () => ({ user }),
      }),
    }) as unknown as ExecutionContext;

  beforeEach(() => {
    jest.clearAllMocks();
    reflector = new Reflector();
    guard = new PermissionsGuard(
      reflector,
      prismaMock as unknown as PrismaService,
    );
  });

  it('allows access when no permissions metadata is set', async () => {
    jest.spyOn(reflector, 'getAllAndOverride').mockReturnValue(undefined);
    await expect(guard.canActivate(createContext())).resolves.toBe(true);
  });

  it('bypasses DB lookup and allows access for SuperAdmin', async () => {
    jest
      .spyOn(reflector, 'getAllAndOverride')
      .mockReturnValue([PERMISSIONS.TENANTS_MANAGE]);

    await expect(
      guard.canActivate(createContext({ id: 'sa-1', isSuperAdmin: true })),
    ).resolves.toBe(true);
    expect(prismaMock.user.findUnique).not.toHaveBeenCalled();
  });

  it('allows access when role grants permission and membership enables required feature', async () => {
    jest
      .spyOn(reflector, 'getAllAndOverride')
      .mockReturnValue([PERMISSIONS.KITCHEN_VIEW]);

    prismaMock.user.findUnique.mockResolvedValue({
      isActive: true,
      tenant: {
        status: 'ACTIVE',
        membership: { hasKitchen: true, hasInventory: false },
      },
      role: {
        rolePermissions: [
          {
            permission: {
              code: PERMISSIONS.KITCHEN_VIEW,
              requiredFeature: MembershipFeature.KITCHEN,
            },
          },
        ],
      },
    });

    await expect(
      guard.canActivate(createContext({ id: 'u-1', isSuperAdmin: false })),
    ).resolves.toBe(true);
  });

  it('blocks access when membership does not enable required feature', async () => {
    jest
      .spyOn(reflector, 'getAllAndOverride')
      .mockReturnValue([PERMISSIONS.KITCHEN_VIEW]);

    prismaMock.user.findUnique.mockResolvedValue({
      isActive: true,
      tenant: {
        status: 'ACTIVE',
        membership: { hasKitchen: false, hasInventory: false },
      },
      role: {
        rolePermissions: [
          {
            permission: {
              code: PERMISSIONS.KITCHEN_VIEW,
              requiredFeature: MembershipFeature.KITCHEN,
            },
          },
        ],
      },
    });

    await expect(
      guard.canActivate(createContext({ id: 'u-1', isSuperAdmin: false })),
    ).rejects.toThrow(ForbiddenException);
  });

  it('blocks access when role does not have the required permission', async () => {
    jest
      .spyOn(reflector, 'getAllAndOverride')
      .mockReturnValue([PERMISSIONS.ORDERS_CANCEL]);

    prismaMock.user.findUnique.mockResolvedValue({
      isActive: true,
      tenant: {
        status: 'ACTIVE',
        membership: { hasKitchen: true, hasInventory: true },
      },
      role: {
        rolePermissions: [
          {
            permission: {
              code: PERMISSIONS.ORDERS_CREATE,
              requiredFeature: null,
            },
          },
        ],
      },
    });

    await expect(
      guard.canActivate(createContext({ id: 'u-1', isSuperAdmin: false })),
    ).rejects.toThrow(ForbiddenException);
  });
});
