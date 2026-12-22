<route lang="yaml">
meta:
  layout: MainLayout
  requiresAuth: true
  scope: PLATFORM
  permission: tenants:read
</route>

<template>
  <q-page class="q-pa-md q-pa-lg-md">
    <div class="row items-center justify-between q-mb-md q-col-gutter-sm">
      <div>
        <div class="text-h5 text-weight-bold text-primary">Bares y Restaurantes</div>
        <div class="text-caption text-grey-7">
          Gestiona los negocios registrados, sus planes de membresía y su estado operativo
        </div>
      </div>

      <q-btn
        v-if="canManageTenants"
        unelevated
        color="primary"
        icon="add_business"
        label="Registrar bar"
        no-caps
        @click="onboardingOpen = true"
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
            placeholder="Buscar por nombre, correo, slug o CIF..."
            @update:model-value="loadTenants"
          >
            <template #prepend>
              <q-icon name="search" />
            </template>
          </q-input>
        </div>

        <div class="col-12 col-sm-3 col-md-3">
          <q-select
            v-model="filters.status"
            outlined
            dense
            clearable
            emit-value
            map-options
            label="Estado"
            :options="TENANT_STATUS_OPTIONS"
            @update:model-value="loadTenants"
          />
        </div>

        <div class="col-12 col-sm-3 col-md-3">
          <q-select
            v-model="filters.membershipId"
            outlined
            dense
            clearable
            emit-value
            map-options
            option-value="id"
            option-label="name"
            label="Membresía"
            :options="membershipStore.items"
            @update:model-value="loadTenants"
          />
        </div>
      </q-card-section>
    </q-card>

    <q-card flat bordered style="border-radius: 0.75rem">
      <q-table
        flat
        row-key="id"
        :rows="tenantStore.items"
        :columns="columns"
        :loading="tenantStore.loading"
        no-data-label="No hay negocios registrados"
        :pagination="{ rowsPerPage: 10 }"
      >
        <template #body-cell-name="props">
          <q-td :props="props">
            <div class="text-weight-bold">{{ props.row.name }}</div>
            <div class="text-caption text-grey-7">{{ props.row.slug }}</div>
          </q-td>
        </template>

        <template #body-cell-contact="props">
          <q-td :props="props">
            <div>{{ props.row.email }}</div>
            <div class="text-caption text-grey-7">{{ props.row.phone || 'Sin teléfono' }}</div>
          </q-td>
        </template>

        <template #body-cell-membership="props">
          <q-td :props="props">
            <div class="text-weight-medium">{{ props.row.membership.name }}</div>
            <div class="row q-gutter-xs q-mt-xs">
              <q-badge v-if="props.row.membership.hasKitchen" color="deep-orange" label="Cocina" />
              <q-badge v-if="props.row.membership.hasInventory" color="indigo" label="Inventario" />
            </div>
          </q-td>
        </template>

        <template #body-cell-usersCount="props">
          <q-td :props="props" class="text-center">
            <q-badge
              outline
              :color="props.row.usersCount >= props.row.membership.maxUsers ? 'warning' : 'primary'"
              :label="`${props.row.usersCount} / ${props.row.membership.maxUsers}`"
            />
          </q-td>
        </template>

        <template #body-cell-status="props">
          <q-td :props="props" class="text-center">
            <q-badge
              :color="TENANT_STATUS_META[props.row.status as TenantStatus]?.color ?? 'grey'"
              :label="
                TENANT_STATUS_META[props.row.status as TenantStatus]?.label ?? props.row.status
              "
            />
          </q-td>
        </template>

        <template #body-cell-actions="props">
          <q-td :props="props" class="text-right">
            <template v-if="canManageTenants">
              <q-btn
                flat
                round
                dense
                color="primary"
                icon="edit"
                @click="openEditDialog(props.row)"
              >
                <q-tooltip>Editar negocio</q-tooltip>
              </q-btn>

              <q-btn
                v-if="props.row.status !== 'ACTIVE'"
                flat
                round
                dense
                color="positive"
                icon="check_circle"
                @click="confirmStatusChange(props.row, 'ACTIVE')"
              >
                <q-tooltip>Activar negocio</q-tooltip>
              </q-btn>

              <q-btn
                v-if="props.row.status === 'ACTIVE'"
                flat
                round
                dense
                color="negative"
                icon="block"
                @click="confirmStatusChange(props.row, 'SUSPENDED')"
              >
                <q-tooltip>Suspender negocio</q-tooltip>
              </q-btn>
            </template>
          </q-td>
        </template>
      </q-table>
    </q-card>

    <TenantOnboardingDialog
      v-model="onboardingOpen"
      :memberships="membershipStore.activeMemberships"
      :saving="tenantStore.saving"
      @submit="handleOnboardingSubmit"
    />

    <TenantEditDialog
      v-model="editOpen"
      :tenant="selectedTenant"
      :memberships="membershipStore.activeMemberships"
      :saving="tenantStore.saving"
      @submit="handleEditSubmit"
    />
  </q-page>
</template>

<script setup lang="ts">
import { computed, onMounted, reactive, ref } from 'vue';
import { type QTableColumn, useQuasar } from 'quasar';
import TenantEditDialog from '@/components/tenants/TenantEditDialog.vue';
import TenantOnboardingDialog from '@/components/tenants/TenantOnboardingDialog.vue';
import { TENANT_STATUS_META, TENANT_STATUS_OPTIONS } from '@/constants/tenant.constants';
import { useAuthStore } from '@/stores/auth.store';
import { useMembershipStore } from '@/stores/membership.store';
import { useTenantStore } from '@/stores/tenant.store';
import type { TenantStatus } from '@/types/auth';
import type {
  CreateTenantOnboardingDto,
  Tenant,
  TenantQuery,
  UpdateTenantDto,
} from '@/types/tenant';

const $q = useQuasar();
const authStore = useAuthStore();
const tenantStore = useTenantStore();
const membershipStore = useMembershipStore();

const onboardingOpen = ref(false);
const editOpen = ref(false);
const selectedTenant = ref<Tenant | null>(null);

const canManageTenants = computed(() => authStore.can('tenants:manage'));

const filters = reactive<{
  search: string | null;
  status: TenantStatus | null;
  membershipId: string | null;
}>({
  search: '',
  status: null,
  membershipId: null,
});

const columns: QTableColumn<Tenant>[] = [
  { name: 'name', label: 'Negocio', field: 'name', align: 'left', sortable: true },
  { name: 'contact', label: 'Contacto', field: 'email', align: 'left' },
  { name: 'taxId', label: 'CIF / Tax ID', field: 'taxId', align: 'left' },
  {
    name: 'membership',
    label: 'Membresía',
    field: (row) => row.membership.name,
    align: 'left',
  },
  {
    name: 'usersCount',
    label: 'Usuarios',
    field: 'usersCount',
    align: 'center',
    sortable: true,
  },
  { name: 'status', label: 'Estado', field: 'status', align: 'center' },
  { name: 'actions', label: 'Acciones', field: 'id', align: 'right' },
];

const loadTenants = async () => {
  const query: TenantQuery = {};
  if (filters.search?.trim()) query.search = filters.search.trim();
  if (filters.status) query.status = filters.status;
  if (filters.membershipId) query.membershipId = filters.membershipId;

  await tenantStore.fetchAll(query);
};

const openEditDialog = (tenant: Tenant) => {
  selectedTenant.value = tenant;
  editOpen.value = true;
};

const handleOnboardingSubmit = async (payload: CreateTenantOnboardingDto) => {
  const success = await tenantStore.createOnboarding(payload);
  if (success) {
    onboardingOpen.value = false;
  }
};

const handleEditSubmit = async (payload: UpdateTenantDto) => {
  if (!selectedTenant.value) return;
  const success = await tenantStore.update(selectedTenant.value.id, payload);
  if (success) {
    editOpen.value = false;
  }
};

const confirmStatusChange = (tenant: Tenant, targetStatus: TenantStatus) => {
  const actionLabel = targetStatus === 'ACTIVE' ? 'activar' : 'suspender';
  $q.dialog({
    title: 'Cambiar estado del negocio',
    message: `¿Seguro que deseas ${actionLabel} "${tenant.name}"?`,
    cancel: { label: 'Cancelar', flat: true },
    ok: {
      label: targetStatus === 'ACTIVE' ? 'Activar' : 'Suspender',
      color: targetStatus === 'ACTIVE' ? 'positive' : 'negative',
      unelevated: true,
    },
    persistent: true,
  }).onOk(() => {
    void tenantStore.updateStatus(tenant.id, targetStatus);
  });
};

onMounted(() => {
  void Promise.all([loadTenants(), membershipStore.fetchAll()]);
});
</script>
