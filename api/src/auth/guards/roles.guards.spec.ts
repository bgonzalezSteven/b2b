import { ExecutionContext, ForbiddenException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { RolesGuard } from './roles.guards';

describe('RolesGuard', () => {
  let reflector: Reflector;
  let guard: RolesGuard;

  const createContext = (user?: Record<string, unknown>): ExecutionContext =>
    ({
      getHandler: () => ({}),
      getClass: () => ({}),
      switchToHttp: () => ({
        getRequest: () => ({ user }),
      }),
    }) as unknown as ExecutionContext;

  beforeEach(() => {
    reflector = new Reflector();
    guard = new RolesGuard(reflector);
  });

  it('allows access when no roles metadata is defined', () => {
    jest.spyOn(reflector, 'getAllAndOverride').mockReturnValue(undefined);
    expect(guard.canActivate(createContext())).toBe(true);
  });

  it('allows access for SuperAdmin regardless of required role', () => {
    jest
      .spyOn(reflector, 'getAllAndOverride')
      .mockReturnValue(['adminRestaurant']);

    expect(
      guard.canActivate(
        createContext({
          id: '1',
          role: 'superAdmin',
          roleId: 'role_admin',
          isSuperAdmin: true,
        }),
      ),
    ).toBe(true);
  });

  it('allows access when user role matches required role', () => {
    jest
      .spyOn(reflector, 'getAllAndOverride')
      .mockReturnValue(['adminRestaurant']);

    expect(
      guard.canActivate(
        createContext({
          id: '2',
          role: 'adminRestaurant',
          roleId: 'role_admin_restaurant',
          isSuperAdmin: false,
        }),
      ),
    ).toBe(true);
  });

  it('throws ForbiddenException when user role does not match', () => {
    jest
      .spyOn(reflector, 'getAllAndOverride')
      .mockReturnValue(['adminRestaurant']);

    expect(() =>
      guard.canActivate(
        createContext({
          id: '3',
          role: 'waiter',
          roleId: 'role_waiter',
          isSuperAdmin: false,
        }),
      ),
    ).toThrow(ForbiddenException);
  });
});
