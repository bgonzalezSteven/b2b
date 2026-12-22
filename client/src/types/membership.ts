export interface Membership {
  id: string;
  name: string;
  description: string | null;
  price: number;
  maxUsers: number;
  hasKitchen: boolean;
  hasInventory: boolean;
  isActive: boolean;
  tenantsCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface CreateMembershipDto {
  name: string;
  description?: string;
  price: number;
  maxUsers: number;
  hasKitchen: boolean;
  hasInventory: boolean;
  isActive: boolean;
}

export type UpdateMembershipDto = Partial<CreateMembershipDto>;

export interface MembershipQuery {
  search?: string;
  isActive?: boolean;
}
