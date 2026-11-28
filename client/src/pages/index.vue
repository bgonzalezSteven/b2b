<route lang="yaml">
meta:
  layout: MainLayout
  requiresAuth: true
</route>

<template>
  <q-page class="flex flex-center q-pa-md">
    <div class="column items-center text-center q-gutter-sm">
      <div class="text-h5 text-weight-bold text-primary">Panel Principal</div>
      <div v-if="authStore.tenant" class="text-subtitle1 text-grey-7">
        Negocio activo: {{ authStore.tenant.name }} ({{ authStore.tenant.membership.name }})
      </div>
      <div v-else-if="authStore.isSuperAdmin" class="text-subtitle1 text-grey-7">
        Modo SuperAdmin de plataforma
      </div>
    </div>
  </q-page>
</template>

<script setup lang="ts">
import { useAuthStore } from '@/stores/auth.store';

const authStore = useAuthStore();
</script>
