export interface JwtPayload {
  sub: string;
  email: string;
  roleId: string;
  role: string;
  isSuperAdmin: boolean;
  tenantId: string | null;
}

export interface AuthenticatedUser {
  id: string;
  email: string;
  roleId: string;
  role: string;
  isSuperAdmin: boolean;
  tenantId: string | null;
}

export interface JwtRefreshUser extends JwtPayload {
  refreshToken: string;
}

export interface AuthUserResponse {
  id: string;
  name: string;
  email: string;
  isSuperAdmin: boolean;
  isActive: boolean;
  roleId: string;
  tenantId: string | null;
  role: {
    id: string;
    name: string;
  };
  permissions: string[];
  tenant: {
    id: string;
    name: string;
    slug: string;
    status: string;
    membership: {
      id: string;
      name: string;
      maxUsers: number;
      hasKitchen: boolean;
      hasInventory: boolean;
    };
  } | null;
}
