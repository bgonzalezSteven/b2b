<template>
  <q-dialog
    :model-value="modelValue"
    persistent
    @update:model-value="emit('update:modelValue', $event)"
  >
    <q-card style="width: 100%; max-width: 640px; border-radius: 1rem">
      <q-card-section class="row items-center justify-between q-pb-sm">
        <div>
          <div class="text-h6 text-weight-bold text-primary">Registrar nuevo bar</div>
          <div class="text-caption text-grey-7">
            Crea el negocio, clona sus roles base y genera su primer administrador
          </div>
        </div>
        <q-btn flat round dense icon="close" :disable="saving" @click="closeDialog" />
      </q-card-section>

      <q-separator />

      <form @submit.prevent="handleSubmit">
        <q-card-section class="q-gutter-y-md scroll" style="max-height: 70vh">
          <div class="text-caption text-weight-bold text-grey-7 text-uppercase">
            1. Datos del negocio
          </div>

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
                label="Identificación fiscal (CIF/NIF/RUT) *"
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
                label="Slug (opcional)"
                hint="Ej: bar-el-mirador (si se omite se genera solo)"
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
                v-model="form.membershipId"
                outlined
                dense
                emit-value
                map-options
                option-value="id"
                :option-label="formatMembershipOption"
                :options="memberships"
                label="Plan de membresía *"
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

          <q-separator class="q-my-sm" />

          <div class="text-caption text-weight-bold text-grey-7 text-uppercase">
            2. Administrador inicial del bar
          </div>

          <div class="row q-col-gutter-md">
            <div class="col-12 col-sm-6">
              <q-input
                v-model="form.adminName"
                outlined
                dense
                label="Nombre del administrador *"
                :error="v$.adminName.$error"
                :error-message="String(v$.adminName.$errors[0]?.$message ?? '')"
              />
            </div>

            <div class="col-12 col-sm-6">
              <q-input
                v-model="form.adminEmail"
                outlined
                dense
                type="email"
                label="Correo de acceso *"
                :error="v$.adminEmail.$error"
                :error-message="String(v$.adminEmail.$errors[0]?.$message ?? '')"
              />
            </div>

            <div class="col-12">
              <q-input
                v-model="form.adminPassword"
                outlined
                dense
                :type="showPassword ? 'text' : 'password'"
                label="Contraseña inicial *"
                :error="v$.adminPassword.$error"
                :error-message="String(v$.adminPassword.$errors[0]?.$message ?? '')"
              >
                <template #append>
                  <q-icon
                    :name="showPassword ? 'visibility_off' : 'visibility'"
                    class="cursor-pointer"
                    @click="showPassword = !showPassword"
                  />
                </template>
              </q-input>
            </div>
          </div>
        </q-card-section>

        <q-separator />

        <q-card-actions align="right" class="q-pa-md q-gutter-sm">
          <q-btn flat label="Cancelar" color="grey-7" :disable="saving" @click="closeDialog" />
          <q-btn
            unelevated
            type="submit"
            label="Crear bar y administrador"
            color="primary"
            :loading="saving"
          />
        </q-card-actions>
      </form>
    </q-card>
  </q-dialog>
</template>

<script setup lang="ts">
import { computed, reactive, ref, watch } from 'vue';
import { useVuelidate } from '@vuelidate/core';
import { email, helpers, maxLength, minLength, required } from '@vuelidate/validators';
import type { Membership } from '@/types/membership';
import type { CreateTenantOnboardingDto } from '@/types/tenant';

interface Props {
  modelValue: boolean;
  memberships: Membership[];
  saving?: boolean;
}

const props = withDefaults(defineProps<Props>(), {
  saving: false,
});

const emit = defineEmits<{
  'update:modelValue': [value: boolean];
  submit: [payload: CreateTenantOnboardingDto];
}>();

const showPassword = ref(false);

interface OnboardingFormState {
  name: string;
  email: string;
  slug: string;
  taxId: string;
  phone: string;
  address: string;
  membershipId: string;
  adminName: string;
  adminEmail: string;
  adminPassword: string;
}

const form = reactive<OnboardingFormState>({
  name: '',
  email: '',
  slug: '',
  taxId: '',
  phone: '',
  address: '',
  membershipId: '',
  adminName: '',
  adminEmail: '',
  adminPassword: '',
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
    validSlug: helpers.withMessage(
      'Solo minúsculas, números y guiones (ej: bar-central)',
      (val: string) => !val.trim() || slugPattern(val.trim()),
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
  adminName: {
    required: helpers.withMessage('El nombre del administrador es obligatorio', required),
    maxLength: helpers.withMessage('Máximo 100 caracteres', maxLength(100)),
  },
  adminEmail: {
    required: helpers.withMessage('El correo del administrador es obligatorio', required),
    email: helpers.withMessage('Formato de correo inválido', email),
  },
  adminPassword: {
    required: helpers.withMessage('La contraseña inicial es obligatoria', required),
    minLength: helpers.withMessage('Mínimo 6 caracteres', minLength(6)),
    maxLength: helpers.withMessage('Máximo 100 caracteres', maxLength(100)),
  },
}));

const v$ = useVuelidate(rules, form);

const formatMembershipOption = (plan: Membership) =>
  `${plan.name} ($${plan.price.toFixed(2)} · máx. ${plan.maxUsers} usuarios)`;

const resetForm = () => {
  form.name = '';
  form.email = '';
  form.slug = '';
  form.taxId = '';
  form.phone = '';
  form.address = '';
  form.membershipId = props.memberships[0]?.id ?? '';
  form.adminName = '';
  form.adminEmail = '';
  form.adminPassword = '';
  showPassword.value = false;
  v$.value.$reset();
};

watch(
  () => props.modelValue,
  (isOpen) => {
    if (isOpen) {
      resetForm();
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

  const payload: CreateTenantOnboardingDto = {
    name: form.name.trim(),
    email: form.email.trim().toLowerCase(),
    taxId: form.taxId.trim(),
    membershipId: form.membershipId,
    adminName: form.adminName.trim(),
    adminEmail: form.adminEmail.trim().toLowerCase(),
    adminPassword: form.adminPassword,
    ...(form.slug.trim() ? { slug: form.slug.trim().toLowerCase() } : {}),
    ...(form.phone.trim() ? { phone: form.phone.trim() } : {}),
    ...(form.address.trim() ? { address: form.address.trim() } : {}),
  };

  emit('submit', payload);
};
</script>
