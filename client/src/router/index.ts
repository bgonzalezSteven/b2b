import { defineRouter } from '#q-app';
import { routes, handleHotUpdate } from 'vue-router/auto-routes';
import {
  createMemoryHistory,
  createRouter,
  createWebHashHistory,
  createWebHistory,
} from 'vue-router';
import type { MenuScope } from '@/config/menu';
import { type MembershipFeature, useAuthStore } from '../stores/auth.store';

export default defineRouter(({ store }) => {
  const createHistory = import.meta.env.QUASAR_SERVER
    ? createMemoryHistory
    : import.meta.env.QUASAR_VUE_ROUTER_MODE === 'history'
      ? createWebHistory
      : createWebHashHistory;

  const Router = createRouter({
    scrollBehavior: () => ({ left: 0, top: 0 }),
    routes,
    history: createHistory(import.meta.env.QUASAR_VUE_ROUTER_BASE),
  });

  let initialAuthCheckPromise: Promise<boolean> | null = null;

  Router.beforeEach(async (to) => {
    const authStore = useAuthStore(store);

    if (!initialAuthCheckPromise) {
      initialAuthCheckPromise = authStore.checkAuth();
    }
    await initialAuthCheckPromise;

    const requiresAuth = Boolean(to.meta.requiresAuth);
    const requiresGuest = Boolean(to.meta.requiresGuest);
    const allowedRoles = to.meta.roles as string[] | undefined;
    const requiredPermission = to.meta.permission as string | undefined;
    const requiredScope = to.meta.scope as MenuScope | undefined;
    const requiredFeature = to.meta.feature as MembershipFeature | undefined;

    if (requiresAuth && !authStore.isAuthenticated) {
      return {
        path: '/auth/login',
        query: { redirect: to.fullPath },
      };
    }

    if (requiresGuest && authStore.isAuthenticated) {
      return { path: '/' };
    }

    if (!requiresAuth) {
      return;
    }

    if (requiredScope === 'PLATFORM' && !authStore.isSuperAdmin) {
      return { path: '/' };
    }

    if (requiredScope === 'TENANT' && authStore.isSuperAdmin) {
      return { path: '/' };
    }

    if (requiredFeature && !authStore.hasFeature(requiredFeature)) {
      return { path: '/' };
    }

    if (requiredPermission && !authStore.can(requiredPermission)) {
      return { path: '/' };
    }

    if (
      allowedRoles &&
      allowedRoles.length > 0 &&
      !authStore.isSuperAdmin &&
      (!authStore.userRole || !allowedRoles.includes(authStore.userRole))
    ) {
      return { path: '/' };
    }
  });

  if (import.meta.hot) {
    handleHotUpdate(Router);
  }

  return Router;
});
