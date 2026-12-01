/**
 * Canonical role names and template keys shared across seeds, onboarding, and guards.
 */
export const ROLES = {
  SUPER_ADMIN: 'superAdmin',
  ADMIN_RESTAURANT: 'adminRestaurant',
  WAITER: 'waiter',
  COOK: 'cook',
} as const;

export const ROLE_TEMPLATE_KEYS = {
  PLATFORM_SUPER_ADMIN: 'platform_super_admin',
  ADMIN_RESTAURANT: 'tpl_admin_restaurant',
  WAITER: 'tpl_waiter',
  COOK: 'tpl_cook',
} as const;

export type RoleName = (typeof ROLES)[keyof typeof ROLES];
export type RoleTemplateKey =
  (typeof ROLE_TEMPLATE_KEYS)[keyof typeof ROLE_TEMPLATE_KEYS];
