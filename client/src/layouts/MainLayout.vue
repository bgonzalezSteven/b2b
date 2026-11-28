<!-- Layout privado principal de la plataforma B2B -->
<template>
  <q-layout view="lHh Lpr lFf">
    <q-header elevated class="bg-primary text-white">
      <q-toolbar>
        <q-btn flat dense round icon="menu" aria-label="Menu" @click="toggleLeftDrawer" />

        <q-toolbar-title class="text-weight-bold"> Plataforma B2B </q-toolbar-title>

        <div class="row items-center q-gutter-sm">
          <div v-if="authStore.user" class="text-caption text-right gt-xs">
            <div class="text-weight-medium">{{ authStore.user.name }}</div>
            <div class="text-grey-3">{{ authStore.userRole }}</div>
          </div>
          <vs-button color="danger" @click="handleLogout">Cerrar sesión</vs-button>
        </div>
      </q-toolbar>
    </q-header>

    <q-drawer v-model="leftDrawerOpen" show-if-above bordered class="bg-grey-1">
      <q-list class="q-pa-sm">
        <q-item-label header class="text-weight-bold text-uppercase text-grey-7">
          Navegación
        </q-item-label>

        <q-item clickable v-ripple to="/" rounded class="q-my-xs">
          <q-item-section avatar>
            <q-icon name="dashboard" color="primary" />
          </q-item-section>
          <q-item-section class="text-weight-medium"> Dashboard </q-item-section>
        </q-item>
      </q-list>
    </q-drawer>

    <q-page-container>
      <router-view />
    </q-page-container>
  </q-layout>
</template>

<script setup lang="ts">
import { ref } from 'vue';
import { useRouter } from 'vue-router';
import { useAuthStore } from '@/stores/auth.store';

const authStore = useAuthStore();
const router = useRouter();
const leftDrawerOpen = ref(false);

const toggleLeftDrawer = () => {
  leftDrawerOpen.value = !leftDrawerOpen.value;
};

const handleLogout = async () => {
  await authStore.logout();
  await router.replace('/auth/login');
};
</script>
