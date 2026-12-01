import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import type { AuthenticatedUser } from '../../auth/interfaces/jwt_payload.interfaces';
import { PrismaService } from '../../prisma/prisma.service';
import type { PermissionCode } from '../constants/permissions.constants';
import { PERMISSIONS_KEY } from '../decorators/permissions.decorator';
import { hasMembershipFeature } from '../utils/membership-feature.util';

/**
 * Enforces granular RBAC permissions plus tenant membership feature ceilings.
 */
@Injectable()
export class PermissionsGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    private readonly prisma: PrismaService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const requiredPermissions = this.reflector.getAllAndOverride<
      PermissionCode[]
    >(PERMISSIONS_KEY, [context.getHandler(), context.getClass()]);

    if (!requiredPermissions || requiredPermissions.length === 0) {
      return true;
    }

    const request = context
      .switchToHttp()
      .getRequest<{ user?: AuthenticatedUser }>();
    const user = request.user;

    if (!user) {
      throw new ForbiddenException('Usuario no autenticado');
    }

    if (user.isSuperAdmin) {
      return true;
    }

    const dbUser = await this.prisma.user.findUnique({
      where: { id: user.id },
      select: {
        isActive: true,
        tenant: {
          select: {
            status: true,
            membership: {
              select: {
                hasKitchen: true,
                hasInventory: true,
              },
            },
          },
        },
        role: {
          select: {
            rolePermissions: {
              select: {
                permission: {
                  select: {
                    code: true,
                    requiredFeature: true,
                  },
                },
              },
            },
          },
        },
      },
    });

    if (!dbUser || !dbUser.isActive) {
      throw new ForbiddenException('Cuenta inactiva o no encontrada');
    }

    if (dbUser.tenant && dbUser.tenant.status !== 'ACTIVE') {
      throw new ForbiddenException(
        'El negocio asociado a esta cuenta no se encuentra activo',
      );
    }

    const grantedByCode = new Map(
      dbUser.role.rolePermissions.map((rp) => [
        rp.permission.code,
        rp.permission.requiredFeature,
      ]),
    );

    for (const required of requiredPermissions) {
      if (!grantedByCode.has(required)) {
        throw new ForbiddenException(
          `No tienes el permiso requerido (${required})`,
        );
      }

      const requiredFeature = grantedByCode.get(required);
      if (
        requiredFeature &&
        !hasMembershipFeature(dbUser.tenant?.membership, requiredFeature)
      ) {
        throw new ForbiddenException(
          'Tu plan de membresía no incluye acceso a este módulo',
        );
      }
    }

    return true;
  }
}
