import { SetMetadata } from '@nestjs/common';

export const ROLES_KEY = 'roles';

/**
 * Declares which role names (or role IDs) are permitted to access a route or controller.
 */
export const Roles = (...roles: string[]) => SetMetadata(ROLES_KEY, roles);
