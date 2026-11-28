import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { ROLES_KEY } from '../decorators/role.decorators';
import type { AuthenticatedUser } from '../interfaces/jwt_payload.interfaces';

/**
 * Authorizes requests against the roles declared via `@Roles(...)`.
 * SuperAdmins always pass role checks.
 */
@Injectable()
export class RolesGuard implements CanActivate {
  constructor(private readonly reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const requiredRoles = this.reflector.getAllAndOverride<string[]>(
      ROLES_KEY,
      [context.getHandler(), context.getClass()],
    );

    if (!requiredRoles || requiredRoles.length === 0) {
      return true;
    }

    const request = context
      .switchToHttp()
      .getRequest<{ user?: AuthenticatedUser }>();
    const user = request.user;

    if (!user) {
      throw new ForbiddenException('No tienes permiso para esta acción');
    }

    if (user.isSuperAdmin) {
      return true;
    }

    const hasRole = requiredRoles.some(
      (role) => user.role === role || user.roleId === role,
    );

    if (!hasRole) {
      throw new ForbiddenException('No tienes permiso para esta acción');
    }

    return true;
  }
}
