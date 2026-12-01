import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { MembershipFeature } from '@prisma/client';
import type { AuthenticatedUser } from '../../auth/interfaces/jwt_payload.interfaces';
import { PrismaService } from '../../prisma/prisma.service';
import { FEATURE_KEY } from '../decorators/feature.decorator';
import { hasMembershipFeature } from '../utils/membership-feature.util';

/**
 * Ensures the user's tenant membership enables the feature required by `@RequiresFeature(...)`.
 */
@Injectable()
export class FeatureGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    private readonly prisma: PrismaService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const requiredFeature = this.reflector.getAllAndOverride<MembershipFeature>(
      FEATURE_KEY,
      [context.getHandler(), context.getClass()],
    );

    if (!requiredFeature) {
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

    if (!user.tenantId) {
      throw new ForbiddenException('Usuario sin tenant asignado');
    }

    const tenant = await this.prisma.tenant.findUnique({
      where: { id: user.tenantId },
      select: {
        status: true,
        membership: {
          select: {
            hasKitchen: true,
            hasInventory: true,
          },
        },
      },
    });

    if (!tenant || tenant.status !== 'ACTIVE') {
      throw new ForbiddenException(
        'El negocio asociado a esta cuenta no se encuentra activo',
      );
    }

    if (!hasMembershipFeature(tenant.membership, requiredFeature)) {
      throw new ForbiddenException(
        'Tu plan de membresía no incluye acceso a este módulo',
      );
    }

    return true;
  }
}
