import { defineStore } from 'pinia';
import { computed, ref } from 'vue';
import { MembershipService } from '@/services/membership.service';
import type {
  CreateMembershipDto,
  Membership,
  MembershipQuery,
  UpdateMembershipDto,
} from '@/types/membership';

export const useMembershipStore = defineStore('memberships', () => {
  const items = ref<Membership[]>([]);
  const loading = ref(false);
  const saving = ref(false);

  const activeMemberships = computed(() => items.value.filter((item) => item.isActive));

  async function fetchAll(query: MembershipQuery = {}): Promise<void> {
    loading.value = true;
    try {
      items.value = await MembershipService.getAll(query);
    } finally {
      loading.value = false;
    }
  }

  async function create(payload: CreateMembershipDto): Promise<boolean> {
    saving.value = true;
    try {
      const created = await MembershipService.create(payload);
      items.value = [...items.value, created].sort((a, b) => a.price - b.price);
      return true;
    } catch {
      return false;
    } finally {
      saving.value = false;
    }
  }

  async function update(id: string, payload: UpdateMembershipDto): Promise<boolean> {
    saving.value = true;
    try {
      const updated = await MembershipService.update(id, payload);
      items.value = items.value
        .map((item) => (item.id === id ? updated : item))
        .sort((a, b) => a.price - b.price);
      return true;
    } catch {
      return false;
    } finally {
      saving.value = false;
    }
  }

  async function toggleActive(membership: Membership): Promise<boolean> {
    return update(membership.id, { isActive: !membership.isActive });
  }

  async function remove(id: string): Promise<boolean> {
    saving.value = true;
    try {
      await MembershipService.remove(id);
      items.value = items.value.filter((item) => item.id !== id);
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
    activeMemberships,
    fetchAll,
    create,
    update,
    toggleActive,
    remove,
  };
});
