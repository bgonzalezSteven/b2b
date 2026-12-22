import { defineStore } from 'pinia';
import { ref } from 'vue';
import { TenantService } from '@/services/tenant.service';
import type { TenantStatus } from '@/types/auth';
import type {
  CreateTenantOnboardingDto,
  Tenant,
  TenantQuery,
  UpdateTenantDto,
} from '@/types/tenant';

export const useTenantStore = defineStore('tenants', () => {
  const items = ref<Tenant[]>([]);
  const loading = ref(false);
  const saving = ref(false);

  async function fetchAll(query: TenantQuery = {}): Promise<void> {
    loading.value = true;
    try {
      items.value = await TenantService.getAll(query);
    } finally {
      loading.value = false;
    }
  }

  async function createOnboarding(payload: CreateTenantOnboardingDto): Promise<boolean> {
    saving.value = true;
    try {
      const created = await TenantService.createOnboarding(payload);
      items.value = [created.tenant, ...items.value];
      return true;
    } catch {
      return false;
    } finally {
      saving.value = false;
    }
  }

  async function update(id: string, payload: UpdateTenantDto): Promise<boolean> {
    saving.value = true;
    try {
      const updated = await TenantService.update(id, payload);
      items.value = items.value.map((item) => (item.id === id ? updated : item));
      return true;
    } catch {
      return false;
    } finally {
      saving.value = false;
    }
  }

  async function updateStatus(id: string, status: TenantStatus): Promise<boolean> {
    saving.value = true;
    try {
      const updated = await TenantService.updateStatus(id, status);
      items.value = items.value.map((item) => (item.id === id ? updated : item));
      return true;
    } catch {
      return false;
    } finally {
      saving.value = false;
    }
  }

  return {
    items,
    loading,
    saving,
    fetchAll,
    createOnboarding,
    update,
    updateStatus,
  };
});
