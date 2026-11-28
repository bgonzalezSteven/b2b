import { createParamDecorator, ExecutionContext } from '@nestjs/common';
import type { AuthenticatedUser } from '../../auth/interfaces/jwt_payload.interfaces';
import { resolveTenantId } from '../utils/tenant-context.util';

/**
 * Extracts the resolved `tenantId` for the current authenticated request.
 */
export const TenantId = createParamDecorator(
  (_data: unknown, ctx: ExecutionContext): string => {
    const request = ctx.switchToHttp().getRequest<{
      user?: AuthenticatedUser;
      headers: Record<string, string | string[] | undefined>;
    }>();

    return resolveTenantId(request.user, request.headers, true);
  },
);
