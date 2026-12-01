export interface LoginDto {
  email: string;
  password: string;
}

export interface UserRole {
  id: string;
  name: string;
}

export interface TenantMembership {
  id: string;
  name: string;
  maxUsers: number;
  hasKitchen: boolean;
  hasInventory: boolean;
}

export type TenantStatus = 'ACTIVE' | 'INACTIVE' | 'SUSPENDED';

export interface UserTenant {
  id: string;
  name: string;
  slug: string;
  status: TenantStatus;
  membership: TenantMembership;
}

export interface UserData {
  id: string;
  name: string;
  email: string;
  isSuperAdmin: boolean;
  isActive: boolean;
  roleId: string;
  tenantId: string | null;
  role: UserRole;
  permissions: string[];
  tenant: UserTenant | null;
}

export interface LoginResponse {
  user: UserData;
  message: string;
  status: number;
}
