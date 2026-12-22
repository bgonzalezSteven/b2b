<!-- Layout privado principal de la plataforma B2B -->
<template>
  <q-layout view="hhh lpR lff">
    <q-header elevated class="bg-primary text-white">
      <q-toolbar>
        <q-btn flat dense round icon="menu" aria-label="Menu" @click="toggleLeftDrawer" />

        <q-toolbar-title :class="isMobile ? 'text-caption text-bold' : 'text-weight-bold'">
          Plataforma B2B
        </q-toolbar-title>

        <div class="row items-center q-gutter-sm">
          <vs-tooltip type="shadow" interactivity>
            <vs-avatar :size="isMobile ? '30' : '40'">
              <q-icon name="account_circle" />
            </vs-avatar>
            <template #content>
              <div class="content-tooltip">
                <div class="body">
                  <div class="text-bold q-pa-md">
                    {{ authStore.user?.name }}
                  </div>
                  <vs-avatar shape="circle" size="100">
                    <img
                      src="src/assets/logo.png"
                      alt=""
                      style="width: 90%; height: 90%; object-fit: cover"
                    />
                  </vs-avatar>
                </div>
                <footer class="q-pt-md text-center row justify-center">
                  <vs-button color="danger" @click="handleLogout"
                    ><q-icon name="logout"
                  /></vs-button>
                </footer>
              </div>
            </template>
          </vs-tooltip>
        </div>
      </q-toolbar>
    </q-header>

    <q-drawer
      show-if-above
      v-model="leftDrawerOpen"
      side="left"
      :behavior="isMobile ? 'mobile' : 'desktop'"
      bordered
    >
      <q-list class="q-pa-sm">
        <q-item-label header class="text-weight-bold text-grey-7"> Menu </q-item-label>

        <SidebarMenuItem
          v-for="item in visibleMenuItems"
          :key="item.to ?? item.label"
          :item="item"
        />
      </q-list>
    </q-drawer>

    <q-page-container>
      <router-view />
    </q-page-container>
  </q-layout>
</template>

<script setup lang="ts">
import SidebarMenuItem from '@/components/layout/SidebarMenuItem.vue';
import { menuItems, filterMenuItems } from '@/config/menu';
import { computed, ref } from 'vue';
import { useRouter } from 'vue-router';
import { useAuthStore } from '@/stores/auth.store';
import { useQuasar } from 'quasar';

const $q = useQuasar();
const isMobile = computed(() => $q.platform.is.mobile);
const authStore = useAuthStore();
const router = useRouter();
const leftDrawerOpen = ref(false);

const visibleMenuItems = computed(() => {
  return filterMenuItems(menuItems, {
    isSuperAdmin: authStore.isSuperAdmin,
    can: authStore.can,
    hasFeature: authStore.hasFeature,
  });
});

const toggleLeftDrawer = () => {
  leftDrawerOpen.value = !leftDrawerOpen.value;
};

const handleLogout = async () => {
  await authStore.logout();
  await router.replace('/auth/login');
};
</script>
