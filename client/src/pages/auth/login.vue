<route lang="yaml">
meta:
  layout: AuthLayout
  requiresGuest: true
</route>

<template>
  <q-page class="flex flex-center q-pa-md">
    <q-card
      flat
      bordered
      class="q-pa-lg shadow-2"
      :style="
        isMobile
          ? 'width: 370px; max-width: 80%; border-radius: 1rem'
          : 'width: 500px; max-width: 90%; border-radius: 1rem'
      "
    >
      <q-card-section class="text-center q-pb-none">
        <div class="text-h5 text-weight-bold text-primary">Bienvenido</div>
        <div class="text-subtitle2 text-grey-7 q-mt-xs">Ingresa a tu cuenta B2B</div>
      </q-card-section>

      <q-card-section class="q-mt-md">
        <form class="con-form" @submit.prevent="handleLogin">
          <vs-input v-model="form.email" block label="Correo electrónico" type="email" label-float>
            <template #message-danger>{{ v$.email.$errors[0]?.$message }}</template>
          </vs-input>
          <vs-input v-model="form.password" block label="Contraseña" type="password" label-float>
            <template #message-danger>{{ v$.password.$errors[0]?.$message }}</template>
          </vs-input>
          <vs-button
            block
            type="submit"
            :loading="isSubmitting"
            :disabled="isSubmitting"
            color="success"
            class="q-mt-lg"
          >
            Iniciar sesión
          </vs-button>
        </form>
      </q-card-section>
    </q-card>
  </q-page>
</template>

<script setup lang="ts">
import { computed, reactive, ref } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { useVuelidate } from '@vuelidate/core';
import { email, helpers, required } from '@vuelidate/validators';
import { useAuthStore } from '@/stores/auth.store';

import { useQuasar } from 'quasar';

const $q = useQuasar();
const isMobile = computed(() => $q.platform.is.mobile);

const router = useRouter();
const route = useRoute();
const authStore = useAuthStore();
const isSubmitting = ref(false);

const form = reactive({
  email: '',
  password: '',
});

const rules = computed(() => ({
  email: {
    required: helpers.withMessage('El correo electrónico es requerido', required),
    email: helpers.withMessage('Debe ser un correo electrónico válido', email),
  },
  password: {
    required: helpers.withMessage('La contraseña es requerida', required),
  },
}));

const v$ = useVuelidate(rules, form);

const handleLogin = async () => {
  const isValid = await v$.value.$validate();
  if (!isValid) return;

  isSubmitting.value = true;
  try {
    const success = await authStore.login({
      email: form.email,
      password: form.password,
    });
    if (success) {
      v$.value.$reset();
      const redirectPath = (route.query.redirect as string) || '/';
      await router.push(redirectPath);
    }
  } finally {
    isSubmitting.value = false;
  }
};
</script>
