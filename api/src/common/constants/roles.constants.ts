/**
 * Canonical role identifiers matching the seeded `Role.name` values in Prisma.
 */
export const ROLES = {
  SUPER_ADMIN: 'superAdmin',
  ADMIN_RESTAURANT: 'adminRestaurant',
  WAITER: 'waiter',
  COOK: 'cook',
} as const;

export type RoleName = (typeof ROLES)[keyof typeof ROLES];
