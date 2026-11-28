import { ForbiddenException } from '@nestjs/common';
import type { AuthenticatedUser } from '../../auth/interfaces/jwt_payload.interfaces';

/**
 * Resolves the effective `tenantId` for an authenticated request.
 * Regular users are strictly locked to their own `user.tenantId`.
 * SuperAdmins may target a specific tenant via the `x-tenant-id` header.
 */
export function resolveTenantId(
  user: AuthenticatedUser | undefined,
  headers: Record<string, string | string[] | undefined>,
  required: true,
): string;
export function resolveTenantId(
  user: AuthenticatedUser | undefined,
  headers: Record<string, string | string[] | undefined>,
  required?: false,
): string | null;
export function resolveTenantId(
  user: AuthenticatedUser | undefined,
  headers: Record<string, string | string[] | undefined>,
  required = false,
): string | null {
  if (!user) {
    throw new ForbiddenException('Usuario no autenticado');
  }

  if (user.isSuperAdmin) {
    const headerTenantId = headers['x-tenant-id'];
    const resolved = Array.isArray(headerTenantId)
      ? headerTenantId[0]
      : headerTenantId;

    const targetTenantId = resolved ?? user.tenantId ?? null;
    if (required && !targetTenantId) {
      throw new ForbiddenException(
        'Debe especificar el encabezado x-tenant-id para operar como SuperAdmin sobre un negocio',
      );
    }
    return targetTenantId;
  }

  if (!user.tenantId) {
    throw new ForbiddenException('Usuario sin tenant asignado');
  }

  return user.tenantId;
}
