<route lang="yaml">
meta:
  layout: MainLayout
  requiresAuth: true
  scope: PLATFORM
  permission: memberships:manage
</route>

<template>
  <q-page class="q-pa-md q-pa-lg-md">
    <div class="row items-center justify-between q-mb-md q-col-gutter-sm">
      <div>
        <div class="text-h5 text-weight-bold text-primary">Membresías</div>
        <div class="text-caption text-grey-7">
          Administra los planes, límites de usuarios y módulos disponibles para cada bar
        </div>
      </div>

      <q-btn
        unelevated
        color="primary"
        icon="add"
        label="Nueva membresía"
        no-caps
        @click="openCreateDialog"
      />
    </div>

    <q-card flat bordered class="q-mb-md" style="border-radius: 0.75rem">
      <q-card-section class="row q-col-gutter-md items-center">
        <div class="col-12 col-sm-6 col-md-4">
          <q-input
            v-model="filters.search"
            outlined
            dense
            clearable
            debounce="350"
            placeholder="Buscar por nombre o descripción..."
            @update:model-value="loadMemberships"
          >
            <template #prepend>
              <q-icon name="search" />
            </template>
          </q-input>
        </div>

        <div class="col-12 col-sm-6 col-md-3">
          <q-select
            v-model="filters.status"
            outlined
            dense
            emit-value
            map-options
            label="Estado"
            :options="statusOptions"
            @update:model-value="loadMemberships"
          />
        </div>
      </q-card-section>
    </q-card>

    <q-card flat bordered style="border-radius: 0.75rem">
      <q-table
        flat
        row-key="id"
        :rows="membershipStore.items"
        :columns="columns"
        :loading="membershipStore.loading"
        no-data-label="No hay membresías registradas"
        :pagination="{ rowsPerPage: 10 }"
      >
        <template #body-cell-price="props">
          <q-td :props="props" class="text-weight-bold">
            {{ formatPrice(props.row.price) }}
          </q-td>
        </template>

        <template #body-cell-modules="props">
          <q-td :props="props">
            <div class="row q-gutter-xs">
              <q-badge
                :color="props.row.hasKitchen ? 'deep-orange' : 'grey-4'"
                :text-color="props.row.hasKitchen ? 'white' : 'grey-7'"
                label="Cocina"
              />
              <q-badge
                :color="props.row.hasInventory ? 'indigo' : 'grey-4'"
                :text-color="props.row.hasInventory ? 'white' : 'grey-7'"
                label="Inventario"
              />
            </div>
          </q-td>
        </template>

        <template #body-cell-isActive="props">
          <q-td :props="props">
            <q-badge
              :color="props.row.isActive ? 'positive' : 'grey-6'"
              :label="props.row.isActive ? 'Activo' : 'Inactivo'"
            />
          </q-td>
        </template>

        <template #body-cell-actions="props">
          <q-td :props="props" class="text-right">
            <q-btn flat round dense color="primary" icon="edit" @click="openEditDialog(props.row)">
              <q-tooltip>Editar</q-tooltip>
            </q-btn>

            <q-btn
              flat
              round
              dense
              :color="props.row.isActive ? 'warning' : 'positive'"
              :icon="props.row.isActive ? 'pause_circle' : 'play_circle'"
              @click="handleToggleActive(props.row)"
            >
              <q-tooltip>{{ props.row.isActive ? 'Desactivar' : 'Activar' }}</q-tooltip>
            </q-btn>

            <q-btn
              flat
              round
              dense
              color="negative"
              icon="delete"
              :disable="props.row.tenantsCount > 0"
              @click="confirmDelete(props.row)"
            >
              <q-tooltip>
                {{
                  props.row.tenantsCount > 0
                    ? 'Tiene bares asociados; desactívala en su lugar'
                    : 'Eliminar'
                }}
              </q-tooltip>
            </q-btn>
          </q-td>
        </template>
      </q-table>
    </q-card>

    <MembershipFormDialog
      v-model="dialogOpen"
      :membership="selectedMembership"
      :saving="membershipStore.saving"
      @submit="handleFormSubmit"
    />
  </q-page>
</template>

<script setup lang="ts">
import { onMounted, reactive, ref } from 'vue';
import { type QTableColumn, useQuasar } from 'quasar';
import MembershipFormDialog from '@/components/memberships/MembershipFormDialog.vue';
import { useMembershipStore } from '@/stores/membership.store';
import type { CreateMembershipDto, Membership, MembershipQuery } from '@/types/membership';

const $q = useQuasar();
const membershipStore = useMembershipStore();

const dialogOpen = ref(false);
const selectedMembership = ref<Membership | null>(null);

const filters = reactive<{ search: string | null; status: 'ALL' | 'ACTIVE' | 'INACTIVE' }>({
  search: '',
  status: 'ALL',
});

const statusOptions = [
  { label: 'Todos', value: 'ALL' },
  { label: 'Activos', value: 'ACTIVE' },
  { label: 'Inactivos', value: 'INACTIVE' },
];

const columns: QTableColumn<Membership>[] = [
  { name: 'name', label: 'Plan', field: 'name', align: 'left', sortable: true },
  {
    name: 'description',
    label: 'Descripción',
    field: (row) => row.description ?? '—',
    align: 'left',
  },
  { name: 'price', label: 'Precio', field: 'price', align: 'left', sortable: true },
  {
    name: 'maxUsers',
    label: 'Máx. usuarios',
    field: 'maxUsers',
    align: 'center',
    sortable: true,
  },
  { name: 'modules', label: 'Módulos', field: 'id', align: 'left' },
  {
    name: 'tenantsCount',
    label: 'Bares',
    field: 'tenantsCount',
    align: 'center',
    sortable: true,
  },
  { name: 'isActive', label: 'Estado', field: 'isActive', align: 'center' },
  { name: 'actions', label: 'Acciones', field: 'id', align: 'right' },
];

const formatPrice = (value: number) => `$${value.toFixed(2)}`;

const loadMemberships = async () => {
  const query: MembershipQuery = {};
  if (filters.search?.trim()) query.search = filters.search.trim();
  if (filters.status === 'ACTIVE') query.isActive = true;
  if (filters.status === 'INACTIVE') query.isActive = false;

  await membershipStore.fetchAll(query);
};

const openCreateDialog = () => {
  selectedMembership.value = null;
  dialogOpen.value = true;
};

const openEditDialog = (membership: Membership) => {
  selectedMembership.value = membership;
  dialogOpen.value = true;
};

const handleFormSubmit = async (payload: CreateMembershipDto) => {
  const success = selectedMembership.value
    ? await membershipStore.update(selectedMembership.value.id, payload)
    : await membershipStore.create(payload);

  if (success) {
    dialogOpen.value = false;
  }
};

const handleToggleActive = async (membership: Membership) => {
  await membershipStore.toggleActive(membership);
};

const confirmDelete = (membership: Membership) => {
  $q.dialog({
    title: 'Eliminar membresía',
    message: `¿Seguro que deseas eliminar el plan "${membership.name}"?`,
    cancel: { label: 'Cancelar', flat: true },
    ok: { label: 'Eliminar', color: 'negative', unelevated: true },
    persistent: true,
  }).onOk(() => {
    void membershipStore.remove(membership.id);
  });
};

onMounted(() => {
  void loadMemberships();
});
</script>
