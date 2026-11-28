<template>
  <component :is="resolvedLayout">
    <router-view />
  </component>
</template>

<script setup lang="ts">
import { computed, defineAsyncComponent, type Component } from 'vue';
import { useRoute } from 'vue-router';

const route = useRoute();

const layouts = import.meta.glob('@/layouts/*.vue') as Record<
  string,
  () => Promise<{ default: Component }>
>;

const resolvedLayout = computed(() => {
  const layoutName = (route.meta.layout as string) || 'MainLayout';
  const layoutPath = `/src/layouts/${layoutName}.vue`;
  const defaultPath = '/src/layouts/MainLayout.vue';

  const loader = layouts[layoutPath] || layouts[defaultPath];

  if (!loader) {
    console.error('[Layout Error]: No se encontró el layout predeterminado (MainLayout).');
    return null;
  }

  return defineAsyncComponent(loader);
});
</script>
