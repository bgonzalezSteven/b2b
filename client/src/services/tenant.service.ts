import { api } from '@/boot/axios';
import type { TenantStatus } from '@/types/auth';
import type {
  CreateTenantOnboardingDto,
  Tenant,
  TenantOnboardingResponse,
  TenantQuery,
  UpdateTenantDto,
} from '@/types/tenant';

export const TenantService = {
  async getAll(query: TenantQuery = {}): Promise<Tenant[]> {
    const params: Record<string, string> = {};
    if (query.search) params.search = query.search;
    if (query.status) params.status = query.status;
    if (query.membershipId) params.membershipId = query.membershipId;

    const response = await api.get<Tenant[]>('/tenants', { params });
    return response.data;
  },

  async getById(id: string): Promise<Tenant> {
    const response = await api.get<Tenant>(`/tenants/${id}`);
    return response.data;
  },

  async getCurrent(): Promise<Tenant> {
    const response = await api.get<Tenant>('/tenants/current');
    return response.data;
  },

  async createOnboarding(data: CreateTenantOnboardingDto): Promise<TenantOnboardingResponse> {
    const response = await api.post<TenantOnboardingResponse>('/tenants/onboarding', data, {
      meta: {
        successMsg: 'Bar y administrador creados correctamente',
      },
    });
    return response.data;
  },

  async update(id: string, data: UpdateTenantDto): Promise<Tenant> {
    const response = await api.patch<Tenant>(`/tenants/${id}`, data, {
      meta: {
        successMsg: 'Negocio actualizado correctamente',
      },
    });
    return response.data;
  },

  async updateStatus(id: string, status: TenantStatus): Promise<Tenant> {
    const response = await api.patch<Tenant>(
      `/tenants/${id}/status`,
      { status },
      {
        meta: {
          successMsg: 'Estado del negocio actualizado',
        },
      },
    );
    return response.data;
  },
};
