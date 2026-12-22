<template>
  <q-dialog
    :model-value="modelValue"
    persistent
    @update:model-value="emit('update:modelValue', $event)"
  >
    <q-card style="width: 100%; max-width: 520px; border-radius: 1rem">
      <q-card-section class="row items-center justify-between q-pb-sm">
        <div class="text-h6 text-weight-bold text-primary">
          {{ isEditing ? 'Editar membresía' : 'Nueva membresía' }}
        </div>
        <q-btn flat round dense icon="close" :disable="saving" @click="closeDialog" />
      </q-card-section>

      <q-separator />

      <form @submit.prevent="handleSubmit">
        <q-card-section class="q-gutter-md">
          <q-input
            v-model="form.name"
            outlined
            dense
            label="Nombre del plan *"
            :error="v$.name.$error"
            :error-message="String(v$.name.$errors[0]?.$message ?? '')"
          />

          <q-input
            v-model="form.description"
            outlined
            dense
            type="textarea"
            rows="2"
            label="Descripción"
            :error="v$.description.$error"
            :error-message="String(v$.description.$errors[0]?.$message ?? '')"
          />

          <div class="row q-col-gutter-md">
            <div class="col-12 col-sm-6">
              <q-input
                v-model.number="form.price"
                outlined
                dense
                type="number"
                step="0.01"
                min="0"
                prefix="$"
                label="Precio mensual *"
                :error="v$.price.$error"
                :error-message="String(v$.price.$errors[0]?.$message ?? '')"
              />
            </div>

            <div class="col-12 col-sm-6">
              <q-input
                v-model.number="form.maxUsers"
                outlined
                dense
                type="number"
                min="1"
                max="500"
                label="Máximo de usuarios *"
                :error="v$.maxUsers.$error"
                :error-message="String(v$.maxUsers.$errors[0]?.$message ?? '')"
              />
            </div>
          </div>

          <div class="column q-gutter-xs q-pt-xs">
            <div class="text-caption text-weight-bold text-grey-7 text-uppercase">
              Módulos incluidos y estado
            </div>
            <q-toggle v-model="form.hasKitchen" label="Incluye módulo de Cocina" color="primary" />
            <q-toggle
              v-model="form.hasInventory"
              label="Incluye módulo de Inventario"
              color="primary"
            />
            <q-toggle
              v-model="form.isActive"
              label="Plan activo para nuevos bares"
              color="positive"
            />
          </div>
        </q-card-section>

        <q-separator />

        <q-card-actions align="right" class="q-pa-md q-gutter-sm">
          <q-btn flat label="Cancelar" color="grey-7" :disable="saving" @click="closeDialog" />
          <q-btn
            unelevated
            type="submit"
            :label="isEditing ? 'Guardar cambios' : 'Crear plan'"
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
import { helpers, integer, maxLength, maxValue, minValue, required } from '@vuelidate/validators';
import type { CreateMembershipDto, Membership } from '@/types/membership';

interface Props {
  modelValue: boolean;
  membership?: Membership | null;
  saving?: boolean;
}

const props = withDefaults(defineProps<Props>(), {
  membership: null,
  saving: false,
});

const emit = defineEmits<{
  'update:modelValue': [value: boolean];
  submit: [payload: CreateMembershipDto];
}>();

const isEditing = computed(() => Boolean(props.membership));

interface MembershipFormState {
  name: string;
  description: string;
  price: number;
  maxUsers: number;
  hasKitchen: boolean;
  hasInventory: boolean;
  isActive: boolean;
}

const form = reactive<MembershipFormState>({
  name: '',
  description: '',
  price: 0,
  maxUsers: 5,
  hasKitchen: false,
  hasInventory: false,
  isActive: true,
});

const rules = computed(() => ({
  name: {
    required: helpers.withMessage('El nombre es obligatorio', required),
    maxLength: helpers.withMessage('Máximo 80 caracteres', maxLength(80)),
  },
  description: {
    maxLength: helpers.withMessage('Máximo 255 caracteres', maxLength(255)),
  },
  price: {
    required: helpers.withMessage('El precio es obligatorio', required),
    minValue: helpers.withMessage('No puede ser negativo', minValue(0)),
  },
  maxUsers: {
    required: helpers.withMessage('El límite es obligatorio', required),
    integer: helpers.withMessage('Debe ser un entero', integer),
    minValue: helpers.withMessage('Mínimo 1 usuario', minValue(1)),
    maxValue: helpers.withMessage('Máximo 500 usuarios', maxValue(500)),
  },
}));

const v$ = useVuelidate(rules, form);

const resetForm = (source?: Membership | null) => {
  form.name = source?.name ?? '';
  form.description = source?.description ?? '';
  form.price = source?.price ?? 0;
  form.maxUsers = source?.maxUsers ?? 5;
  form.hasKitchen = source?.hasKitchen ?? false;
  form.hasInventory = source?.hasInventory ?? false;
  form.isActive = source?.isActive ?? true;
  v$.value.$reset();
};

watch(
  () => [props.modelValue, props.membership] as const,
  ([isOpen, selected]) => {
    if (isOpen) {
      resetForm(selected);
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
    ...(form.description?.trim() ? { description: form.description.trim() } : {}),
    price: Number(form.price),
    maxUsers: Number(form.maxUsers),
    hasKitchen: form.hasKitchen,
    hasInventory: form.hasInventory,
    isActive: form.isActive,
  });
};
</script>
