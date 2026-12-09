<template>
  <q-expansion-item
    v-if="item.children?.length"
    :icon="item.icon"
    :label="item.label"
    :default-opened="hasActiveDescendant(item)"
    :header-inset-level="level * 0.35"
    expand-separator
    dense-toggle
    class="rounded-borders q-my-xs"
  >
    <SidebarMenuItem
      v-for="child in item.children"
      :key="child.to ?? child.label"
      :item="child"
      :level="level + 1"
    />
  </q-expansion-item>

  <q-item
    v-else-if="item.to"
    clickable
    v-ripple
    :to="item.to"
    :exact="Boolean(item.exact)"
    :inset-level="level * 0.35"
    active-class="bg-primary text-white"
    class="rounded-borders q-my-xs"
  >
    <q-item-section avatar>
      <q-icon :name="item.icon" size="xs" />
    </q-item-section>
    <q-item-section class="text-weight-medium">
      {{ item.label }}
    </q-item-section>
  </q-item>
</template>

<script setup lang="ts">
import { useRoute } from 'vue-router';
import type { MenuItem } from '@/config/menu';

interface Props {
  item: MenuItem;
  level?: number;
}

withDefaults(defineProps<Props>(), {
  level: 0,
});

const route = useRoute();

const hasActiveDescendant = (node: MenuItem): boolean => {
  if (node.to) {
    return node.exact ? route.path === node.to : route.path.startsWith(node.to);
  }
  return node.children?.some((child) => hasActiveDescendant(child)) ?? false;
};
</script>
