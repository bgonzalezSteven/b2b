import type { TenantStatus } from '@/types/auth';

export const TENANT_STATUS_META: Record<TenantStatus, { label: string; color: string }> = {
  ACTIVE: { label: 'Activo', color: 'positive' },
  INACTIVE: { label: 'Inactivo', color: 'grey-6' },
  SUSPENDED: { label: 'Suspendido', color: 'negative' },
};

export const TENANT_STATUS_OPTIONS: Array<{ label: string; value: TenantStatus }> = [
  { label: 'Activo', value: 'ACTIVE' },
  { label: 'Inactivo', value: 'INACTIVE' },
  { label: 'Suspendido', value: 'SUSPENDED' },
];
