import { api } from '@/boot/axios';
import type {
  CreateMembershipDto,
  Membership,
  MembershipQuery,
  UpdateMembershipDto,
} from '@/types/membership';

export const MembershipService = {
  async getAll(query: MembershipQuery = {}): Promise<Membership[]> {
    const params: Record<string, string | boolean> = {};
    if (query.search) params.search = query.search;
    if (typeof query.isActive === 'boolean') params.isActive = query.isActive;

    const response = await api.get<Membership[]>('/memberships', { params });
    return response.data;
  },

  async getById(id: string): Promise<Membership> {
    const response = await api.get<Membership>(`/memberships/${id}`);
    return response.data;
  },

  async create(data: CreateMembershipDto): Promise<Membership> {
    const response = await api.post<Membership>('/memberships', data, {
      meta: {
        successMsg: 'Membresía creada correctamente',
      },
    });
    return response.data;
  },

  async update(id: string, data: UpdateMembershipDto): Promise<Membership> {
    const response = await api.patch<Membership>(`/memberships/${id}`, data, {
      meta: {
        successMsg: 'Membresía actualizada correctamente',
      },
    });
    return response.data;
  },

  async remove(id: string): Promise<void> {
    await api.delete(`/memberships/${id}`, {
      meta: {
        successMsg: 'Membresía eliminada correctamente',
      },
    });
  },
};
