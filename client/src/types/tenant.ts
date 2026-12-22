import type { TenantStatus } from './auth';

export interface TenantMembershipSummary {
  id: string;
  name: string;
  price: number;
  maxUsers: number;
  hasKitchen: boolean;
  hasInventory: boolean;
  isActive: boolean;
}

export interface Tenant {
  id: string;
  name: string;
  email: string;
  slug: string;
  taxId: string;
  phone: string | null;
  address: string | null;
  status: TenantStatus;
  membershipId: string;
  membership: TenantMembershipSummary;
  usersCount: number;
  rolesCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface CreateTenantOnboardingDto {
  name: string;
  email: string;
  slug?: string;
  taxId: string;
  phone?: string;
  address?: string;
  membershipId: string;
  adminName: string;
  adminEmail: string;
  adminPassword: string;
}

export interface UpdateTenantDto {
  name?: string;
  email?: string;
  slug?: string;
  taxId?: string;
  phone?: string;
  address?: string;
  membershipId?: string;
  status?: TenantStatus;
}

export interface TenantQuery {
  search?: string;
  status?: TenantStatus;
  membershipId?: string;
}

export interface TenantOnboardingResponse {
  tenant: Tenant;
  adminUser: {
    id: string;
    name: string;
    email: string;
    roleId: string;
  };
}
