import { defineStore } from 'pinia';
import { computed, ref } from 'vue';
import { AuthService } from '@/services/auth.services';
import type { LoginDto, TenantMembership, UserData } from '@/types/auth';

export type MembershipFeature = keyof Pick<TenantMembership, 'hasKitchen' | 'hasInventory'>;

export const useAuthStore = defineStore('auth', () => {
  const user = ref<UserData | null>(null);

  const isAuthenticated = computed(() => !!user.value);
  const isSuperAdmin = computed(() => Boolean(user.value?.isSuperAdmin));
  const userRole = computed(() => user.value?.role?.name ?? null);
  const permissions = computed(() => user.value?.permissions ?? []);
  const tenant = computed(() => user.value?.tenant ?? null);

  function hasFeature(feature: MembershipFeature): boolean {
    if (isSuperAdmin.value) return true;
    return Boolean(user.value?.tenant?.membership?.[feature]);
  }

  function can(permission: string): boolean {
    if (isSuperAdmin.value) return true;
    return permissions.value.includes(permission);
  }

  async function login(credentials: LoginDto): Promise<boolean> {
    try {
      user.value = await AuthService.login(credentials);
      return true;
    } catch {
      user.value = null;
      return false;
    }
  }

  async function checkAuth(): Promise<boolean> {
    try {
      user.value = await AuthService.me();
      return true;
    } catch {
      user.value = null;
      return false;
    }
  }

  async function logout(): Promise<void> {
    try {
      await AuthService.logout();
    } catch (error) {
      console.error('Error during logout:', error);
    } finally {
      user.value = null;
    }
  }

  return {
    user,
    isAuthenticated,
    isSuperAdmin,
    userRole,
    permissions,
    tenant,
    hasFeature,
    can,
    login,
    checkAuth,
    logout,
  };
});
