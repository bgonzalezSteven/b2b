import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
} from '@nestjs/common';
import type { AuthenticatedUser } from '../../auth/interfaces/jwt_payload.interfaces';

/**
 * Ensures authenticated non-SuperAdmin users belong to a valid tenant.
 */
@Injectable()
export class TenantGuard implements CanActivate {
  canActivate(context: ExecutionContext): boolean {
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

    return true;
  }
}
