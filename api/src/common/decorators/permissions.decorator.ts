import { SetMetadata } from '@nestjs/common';
import type { PermissionCode } from '../constants/permissions.constants';

export const PERMISSIONS_KEY = 'permissions';

/**
 * Declares granular permission codes required to invoke a route or controller.
 */
export const RequirePermissions = (...permissions: PermissionCode[]) =>
  SetMetadata(PERMISSIONS_KEY, permissions);
