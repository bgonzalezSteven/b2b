import type { MembershipFeature } from '@/stores/auth.store';

export type MenuScope = 'PLATFORM' | 'TENANT' | 'SHARED';

export interface MenuItem {
  label: string;
  icon: string;
  to?: string;
  exact?: boolean;
  permission?: string;
  scope?: MenuScope;
  feature?: MembershipFeature;
  children?: MenuItem[];
}

export interface MenuAccessContext {
  isSuperAdmin: boolean;
  can: (permission: string) => boolean;
  hasFeature: (feature: MembershipFeature) => boolean;
}

export const menuItems: MenuItem[] = [
  {
    label: 'Dashboard',
    icon: 'dashboard',
    to: '/',
    exact: true,
    scope: 'SHARED',
  },
  {
    label: 'Membresías',
    icon: 'card_membership',
    to: '/admin/memberships',
    permission: 'memberships:manage',
    scope: 'PLATFORM',
  },
  {
    label: 'Bares',
    icon: 'local_bar',
    to: '/admin/tenants',
    permission: 'tenants:read',
    scope: 'PLATFORM',
  },
  {
    label: 'Empleados',
    icon: 'badge',
    scope: 'TENANT',
    children: [
      {
        label: 'Personal',
        icon: 'group',
        to: '/users',
        permission: 'users:read',
      },
      {
        label: 'Roles y Permisos',
        icon: 'admin_panel_settings',
        to: '/roles',
        permission: 'roles:read',
      },
    ],
  },
  {
    label: 'Configuración',
    icon: 'settings',
    scope: 'SHARED',
    children: [
      {
        label: 'Datos del local',
        icon: 'storefront',
        to: '/config/business',
        permission: 'users:manage',
        scope: 'TENANT',
      },
      {
        label: 'Plantillas de Roles',
        icon: 'tune',
        to: '/roles',
        permission: 'roles:read',
        scope: 'PLATFORM',
      },
    ],
  },
  {
    label: 'Cocina',
    icon: 'soup_kitchen',
    to: '/kitchen',
    permission: 'kitchen:view',
    scope: 'TENANT',
    feature: 'hasKitchen',
  },
];

function isItemAllowed(item: MenuItem, ctx: MenuAccessContext): boolean {
  if (item.scope === 'PLATFORM' && !ctx.isSuperAdmin) return false;
  if (item.scope === 'TENANT' && ctx.isSuperAdmin) return false;
  if (item.feature && !ctx.hasFeature(item.feature)) return false;
  if (item.permission && !ctx.can(item.permission)) return false;
  return true;
}

export function filterMenuItems(items: MenuItem[], ctx: MenuAccessContext): MenuItem[] {
  const result: MenuItem[] = [];

  for (const item of items) {
    if (!isItemAllowed(item, ctx)) continue;

    if (item.children) {
      const visibleChildren = filterMenuItems(item.children, ctx);
      if (visibleChildren.length === 0) continue;
      result.push({ ...item, children: visibleChildren });
      continue;
    }

    if (item.to) {
      result.push(item);
    }
  }

  return result;
}
