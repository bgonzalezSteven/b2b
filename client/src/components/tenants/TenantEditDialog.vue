<template>
  <q-dialog
    :model-value="modelValue"
    persistent
    @update:model-value="emit('update:modelValue', $event)"
  >
    <q-card style="width: 100%; max-width: 580px; border-radius: 1rem">
      <q-card-section class="row items-center justify-between q-pb-sm">
        <div class="text-h6 text-weight-bold text-primary">Editar negocio</div>
        <q-btn flat round dense icon="close" :disable="saving" @click="closeDialog" />
      </q-card-section>

      <q-separator />

      <form @submit.prevent="handleSubmit">
        <q-card-section class="q-gutter-y-md scroll" style="max-height: 70vh">
          <div class="row q-col-gutter-md">
            <div class="col-12 col-sm-6">
              <q-input
                v-model="form.name"
                outlined
                dense
                label="Nombre del bar *"
                :error="v$.name.$error"
                :error-message="String(v$.name.$errors[0]?.$message ?? '')"
              />
            </div>

            <div class="col-12 col-sm-6">
              <q-input
                v-model="form.taxId"
                outlined
                dense
                label="Identificación fiscal *"
                :error="v$.taxId.$error"
                :error-message="String(v$.taxId.$errors[0]?.$message ?? '')"
              />
            </div>

            <div class="col-12 col-sm-6">
              <q-input
                v-model="form.email"
                outlined
                dense
                type="email"
                label="Correo del negocio *"
                :error="v$.email.$error"
                :error-message="String(v$.email.$errors[0]?.$message ?? '')"
              />
            </div>

            <div class="col-12 col-sm-6">
              <q-input
                v-model="form.slug"
                outlined
                dense
                label="Slug *"
                :error="v$.slug.$error"
                :error-message="String(v$.slug.$errors[0]?.$message ?? '')"
              />
            </div>

            <div class="col-12 col-sm-6">
              <q-input
                v-model="form.phone"
                outlined
                dense
                label="Teléfono"
                :error="v$.phone.$error"
                :error-message="String(v$.phone.$errors[0]?.$message ?? '')"
              />
            </div>

            <div class="col-12 col-sm-6">
              <q-select
                v-model="form.status"
                outlined
                dense
                emit-value
                map-options
                :options="TENANT_STATUS_OPTIONS"
                label="Estado *"
              />
            </div>

            <div class="col-12">
              <q-select
                v-model="form.membershipId"
                outlined
                dense
                emit-value
                map-options
                option-value="id"
                :option-label="formatMembershipOption"
                :options="memberships"
                label="Plan de membresía *"
                :hint="tenant ? `Usuarios actuales en este bar: ${tenant.usersCount}` : undefined"
                :error="v$.membershipId.$error"
                :error-message="String(v$.membershipId.$errors[0]?.$message ?? '')"
              />
            </div>

            <div class="col-12">
              <q-input
                v-model="form.address"
                outlined
                dense
                label="Dirección"
                :error="v$.address.$error"
                :error-message="String(v$.address.$errors[0]?.$message ?? '')"
              />
            </div>
          </div>
        </q-card-section>

        <q-separator />

        <q-card-actions align="right" class="q-pa-md q-gutter-sm">
          <q-btn flat label="Cancelar" color="grey-7" :disable="saving" @click="closeDialog" />
          <q-btn
            unelevated
            type="submit"
            label="Guardar cambios"
            color="primary"
            :loading="saving"
          />
        </q-card-actions>
      </form>
    </q-card>
  </q-dialog>
</template>

<script setup lang="ts">
import { computed, reactive, watch } from 'vue';
import { useVuelidate } from '@vuelidate/core';
import { email, helpers, maxLength, required } from '@vuelidate/validators';
import { TENANT_STATUS_OPTIONS } from '@/constants/tenant.constants';
import type { TenantStatus } from '@/types/auth';
import type { Membership } from '@/types/membership';
import type { Tenant, UpdateTenantDto } from '@/types/tenant';

interface Props {
  modelValue: boolean;
  tenant: Tenant | null;
  memberships: Membership[];
  saving?: boolean;
}

const props = withDefaults(defineProps<Props>(), {
  saving: false,
});

const emit = defineEmits<{
  'update:modelValue': [value: boolean];
  submit: [payload: UpdateTenantDto];
}>();

interface EditTenantFormState {
  name: string;
  email: string;
  slug: string;
  taxId: string;
  phone: string;
  address: string;
  membershipId: string;
  status: TenantStatus;
}

const form = reactive<EditTenantFormState>({
  name: '',
  email: '',
  slug: '',
  taxId: '',
  phone: '',
  address: '',
  membershipId: '',
  status: 'ACTIVE',
});

const slugPattern = helpers.regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/);

const rules = computed(() => ({
  name: {
    required: helpers.withMessage('El nombre del bar es obligatorio', required),
    maxLength: helpers.withMessage('Máximo 100 caracteres', maxLength(100)),
  },
  email: {
    required: helpers.withMessage('El correo del negocio es obligatorio', required),
    email: helpers.withMessage('Formato de correo inválido', email),
  },
  slug: {
    required: helpers.withMessage('El slug es obligatorio', required),
    validSlug: helpers.withMessage('Solo minúsculas, números y guiones', (val: string) =>
      slugPattern(val.trim()),
    ),
    maxLength: helpers.withMessage('Máximo 80 caracteres', maxLength(80)),
  },
  taxId: {
    required: helpers.withMessage('El identificador fiscal es obligatorio', required),
    maxLength: helpers.withMessage('Máximo 40 caracteres', maxLength(40)),
  },
  phone: {
    maxLength: helpers.withMessage('Máximo 30 caracteres', maxLength(30)),
  },
  address: {
    maxLength: helpers.withMessage('Máximo 200 caracteres', maxLength(200)),
  },
  membershipId: {
    required: helpers.withMessage('Selecciona una membresía', required),
  },
}));

const v$ = useVuelidate(rules, form);

const formatMembershipOption = (plan: Membership) =>
  `${plan.name} ($${plan.price.toFixed(2)} · máx. ${plan.maxUsers} usuarios)`;

const syncForm = (source: Tenant | null) => {
  form.name = source?.name ?? '';
  form.email = source?.email ?? '';
  form.slug = source?.slug ?? '';
  form.taxId = source?.taxId ?? '';
  form.phone = source?.phone ?? '';
  form.address = source?.address ?? '';
  form.membershipId = source?.membershipId ?? '';
  form.status = source?.status ?? 'ACTIVE';
  v$.value.$reset();
};

watch(
  () => [props.modelValue, props.tenant] as const,
  ([isOpen, selected]) => {
    if (isOpen) {
      syncForm(selected);
    }
  },
  { immediate: true },
);

const closeDialog = () => {
  emit('update:modelValue', false);
};

const handleSubmit = async () => {
  const isValid = await v$.value.$validate();
  if (!isValid) return;

  emit('submit', {
    name: form.name.trim(),
    email: form.email.trim().toLowerCase(),
    slug: form.slug.trim().toLowerCase(),
    taxId: form.taxId.trim(),
    phone: form.phone.trim(),
    address: form.address.trim(),
    membershipId: form.membershipId,
    status: form.status,
  });
};
</script>
