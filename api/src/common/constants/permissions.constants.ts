import { MembershipFeature, PermissionScope } from '@prisma/client';
import { ROLE_TEMPLATE_KEYS, ROLES } from './roles.constants';

export const PERMISSIONS = {
  // Platform-only permissions (SuperAdmin)
  MEMBERSHIPS_MANAGE: 'memberships:manage',
  TENANTS_READ: 'tenants:read',
  TENANTS_MANAGE: 'tenants:manage',

  // Tenant administration
  USERS_READ: 'users:read',
  USERS_MANAGE: 'users:manage',
  ROLES_READ: 'roles:read',
  ROLES_MANAGE: 'roles:manage',
  MENU_READ: 'menu:read',
  MENU_MANAGE: 'menu:manage',
  REPORTS_VIEW: 'reports:view',

  // Restaurant floor & POS operations
  TABLES_VIEW: 'tables:view',
  ORDERS_CREATE: 'orders:create',
  ORDERS_UPDATE: 'orders:update',
  ORDERS_CANCEL: 'orders:cancel',
  PAYMENTS_COLLECT: 'payments:collect',
  DISCOUNTS_APPLY: 'discounts:apply',
  CASH_REGISTER_CLOSE: 'cash_register:close',

  // Membership-gated modules
  KITCHEN_VIEW: 'kitchen:view',
  KITCHEN_UPDATE: 'kitchen:update',
  INVENTORY_READ: 'inventory:read',
  INVENTORY_MANAGE: 'inventory:manage',
} as const;

export type PermissionCode = (typeof PERMISSIONS)[keyof typeof PERMISSIONS];

export interface PermissionDefinition {
  code: PermissionCode;
  module: string;
  description: string;
  scope: PermissionScope;
  requiredFeature?: MembershipFeature;
}

export const PERMISSIONS_CATALOG: readonly PermissionDefinition[] = [
  {
    code: PERMISSIONS.MEMBERSHIPS_MANAGE,
    module: 'memberships',
    description: 'Crear, editar y desactivar planes de membresía',
    scope: PermissionScope.PLATFORM,
  },
  {
    code: PERMISSIONS.TENANTS_READ,
    module: 'tenants',
    description: 'Listar y consultar negocios registrados',
    scope: PermissionScope.PLATFORM,
  },
  {
    code: PERMISSIONS.TENANTS_MANAGE,
    module: 'tenants',
    description: 'Crear, editar, suspender y asignar membresías a negocios',
    scope: PermissionScope.PLATFORM,
  },
  {
    code: PERMISSIONS.USERS_READ,
    module: 'users',
    description: 'Ver listado de empleados del negocio',
    scope: PermissionScope.TENANT,
  },
  {
    code: PERMISSIONS.USERS_MANAGE,
    module: 'users',
    description: 'Crear, editar y desactivar empleados del negocio',
    scope: PermissionScope.TENANT,
  },
  {
    code: PERMISSIONS.ROLES_READ,
    module: 'roles',
    description: 'Consultar roles y permisos del negocio',
    scope: PermissionScope.TENANT,
  },
  {
    code: PERMISSIONS.ROLES_MANAGE,
    module: 'roles',
    description: 'Crear roles y ajustar permisos del negocio',
    scope: PermissionScope.TENANT,
  },
  {
    code: PERMISSIONS.MENU_READ,
    module: 'menu',
    description: 'Consultar carta, categorías y precios',
    scope: PermissionScope.TENANT,
  },
  {
    code: PERMISSIONS.MENU_MANAGE,
    module: 'menu',
    description: 'Crear y modificar productos y precios de la carta',
    scope: PermissionScope.TENANT,
  },
  {
    code: PERMISSIONS.REPORTS_VIEW,
    module: 'reports',
    description: 'Consultar reportes de ventas y métricas del negocio',
    scope: PermissionScope.TENANT,
  },
  {
    code: PERMISSIONS.TABLES_VIEW,
    module: 'tables',
    description: 'Ver mesas y su estado de ocupación',
    scope: PermissionScope.TENANT,
  },
  {
    code: PERMISSIONS.ORDERS_CREATE,
    module: 'orders',
    description: 'Abrir comandas y tomar pedidos',
    scope: PermissionScope.TENANT,
  },
  {
    code: PERMISSIONS.ORDERS_UPDATE,
    module: 'orders',
    description: 'Agregar o modificar ítems en comandas activas',
    scope: PermissionScope.TENANT,
  },
  {
    code: PERMISSIONS.ORDERS_CANCEL,
    module: 'orders',
    description: 'Anular comandas enviadas o cobradas',
    scope: PermissionScope.TENANT,
  },
  {
    code: PERMISSIONS.PAYMENTS_COLLECT,
    module: 'payments',
    description: 'Cobrar cuentas y emitir comprobantes',
    scope: PermissionScope.TENANT,
  },
  {
    code: PERMISSIONS.DISCOUNTS_APPLY,
    module: 'payments',
    description: 'Aplicar descuentos o cortesías sobre cuentas',
    scope: PermissionScope.TENANT,
  },
  {
    code: PERMISSIONS.CASH_REGISTER_CLOSE,
    module: 'payments',
    description: 'Realizar arqueo y cierre de caja',
    scope: PermissionScope.TENANT,
  },
  {
    code: PERMISSIONS.KITCHEN_VIEW,
    module: 'kitchen',
    description: 'Visualizar pantalla de comandas en cocina',
    scope: PermissionScope.TENANT,
    requiredFeature: MembershipFeature.KITCHEN,
  },
  {
    code: PERMISSIONS.KITCHEN_UPDATE,
    module: 'kitchen',
    description: 'Actualizar estado de preparación de platos',
    scope: PermissionScope.TENANT,
    requiredFeature: MembershipFeature.KITCHEN,
  },
  {
    code: PERMISSIONS.INVENTORY_READ,
    module: 'inventory',
    description: 'Consultar stock de insumos y productos',
    scope: PermissionScope.TENANT,
    requiredFeature: MembershipFeature.INVENTORY,
  },
  {
    code: PERMISSIONS.INVENTORY_MANAGE,
    module: 'inventory',
    description: 'Registrar entradas, salidas y ajustes de inventario',
    scope: PermissionScope.TENANT,
    requiredFeature: MembershipFeature.INVENTORY,
  },
];

export const TENANT_PERMISSION_CODES: readonly PermissionCode[] =
  PERMISSIONS_CATALOG.filter((p) => p.scope === PermissionScope.TENANT).map(
    (p) => p.code,
  );

/**
 * Minimum permissions that cannot be stripped from the restaurant admin role
 * so a tenant owner cannot accidentally lock themselves out.
 */
export const PROTECTED_ADMIN_PERMISSIONS: readonly PermissionCode[] = [
  PERMISSIONS.USERS_READ,
  PERMISSIONS.USERS_MANAGE,
  PERMISSIONS.ROLES_READ,
  PERMISSIONS.ROLES_MANAGE,
];

export interface RoleTemplateDefinition {
  templateKey: string;
  name: string;
  description: string;
  scope: PermissionScope;
  isSystem: boolean;
  isTemplate: boolean;
  permissions: readonly PermissionCode[];
}

export const ROLE_TEMPLATES: readonly RoleTemplateDefinition[] = [
  {
    templateKey: ROLE_TEMPLATE_KEYS.PLATFORM_SUPER_ADMIN,
    name: ROLES.SUPER_ADMIN,
    description: 'Acceso completo a la plataforma SaaS',
    scope: PermissionScope.PLATFORM,
    isSystem: true,
    isTemplate: false,
    permissions: PERMISSIONS_CATALOG.map((p) => p.code),
  },
  {
    templateKey: ROLE_TEMPLATE_KEYS.ADMIN_RESTAURANT,
    name: ROLES.ADMIN_RESTAURANT,
    description:
      'Administrador del negocio con control operativo y de personal',
    scope: PermissionScope.TENANT,
    isSystem: true,
    isTemplate: true,
    permissions: TENANT_PERMISSION_CODES,
  },
  {
    templateKey: ROLE_TEMPLATE_KEYS.WAITER,
    name: ROLES.WAITER,
    description: 'Camarero / Mesero para atención de mesas, pedidos y cobros',
    scope: PermissionScope.TENANT,
    isSystem: false,
    isTemplate: true,
    permissions: [
      PERMISSIONS.MENU_READ,
      PERMISSIONS.TABLES_VIEW,
      PERMISSIONS.ORDERS_CREATE,
      PERMISSIONS.ORDERS_UPDATE,
      PERMISSIONS.PAYMENTS_COLLECT,
    ],
  },
  {
    templateKey: ROLE_TEMPLATE_KEYS.COOK,
    name: ROLES.COOK,
    description: 'Cocinero / Chef para gestión de comandas en cocina',
    scope: PermissionScope.TENANT,
    isSystem: false,
    isTemplate: true,
    permissions: [
      PERMISSIONS.MENU_READ,
      PERMISSIONS.KITCHEN_VIEW,
      PERMISSIONS.KITCHEN_UPDATE,
      PERMISSIONS.INVENTORY_READ,
    ],
  },
];
