import {
  CallHandler,
  ExecutionContext,
  Injectable,
  NestInterceptor,
} from '@nestjs/common';
import { Observable } from 'rxjs';
import type { AuthenticatedUser } from '../../auth/interfaces/jwt_payload.interfaces';
import { resolveTenantId } from '../utils/tenant-context.util';

export interface TenantScopedRequest {
  user?: AuthenticatedUser;
  tenantId?: string | null;
  headers: Record<string, string | string[] | undefined>;
}

/**
 * Attaches `request.tenantId` from the authenticated user context without
 * mutating `request.body` or `request.query`, preserving strict DTO validation.
 */
@Injectable()
export class TenantInterceptor implements NestInterceptor {
  intercept(context: ExecutionContext, next: CallHandler): Observable<unknown> {
    const request = context.switchToHttp().getRequest<TenantScopedRequest>();

    if (request.user) {
      request.tenantId = resolveTenantId(request.user, request.headers, false);
    }

    return next.handle();
  }
}
