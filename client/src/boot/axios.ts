import { defineBoot } from '#q-app';
import type { AxiosError, AxiosInstance, InternalAxiosRequestConfig } from 'axios';
import axios from 'axios';
import { Notify } from 'quasar';

declare module 'axios' {
  export interface AxiosRequestConfig {
    meta?: {
      successMsg?: string;
      errorMsg?: string;
      skipErrorNotify?: boolean;
      skipAuthRefresh?: boolean;
    };
  }
}

interface RetryableRequestConfig extends InternalAxiosRequestConfig {
  _retry?: boolean;
}

const resolveBaseUrl = (): string => {
  if (import.meta.env.VITE_API_URL) {
    return import.meta.env.VITE_API_URL;
  }
  if (typeof window !== 'undefined') {
    return `${window.location.protocol}//${window.location.hostname}:3000`;
  }
  return 'http://localhost:3000';
};

const api: AxiosInstance = axios.create({
  baseURL: resolveBaseUrl(),
  withCredentials: true,
  headers: {
    'Content-Type': 'application/json',
  },
});
let isRefreshing = false;
let failedQueue: Array<{
  resolve: (value?: unknown) => void;
  reject: (reason?: unknown) => void;
}> = [];

const processQueue = (error: unknown = null) => {
  failedQueue.forEach((prom) => {
    if (error) prom.reject(error);
    else prom.resolve();
  });
  failedQueue = [];
};

export default defineBoot(({ router, app }) => {
  api.interceptors.response.use(
    (response) => {
      if (response.config.meta?.successMsg) {
        Notify.create({
          type: 'positive',
          message: response.config.meta.successMsg,
          position: 'bottom',
        });
      }
      return response;
    },

    async (error: AxiosError<{ message?: string | string[] }>) => {
      const originalRequest = error.config as RetryableRequestConfig | undefined;

      if (
        originalRequest &&
        error.response?.status === 401 &&
        !originalRequest._retry &&
        !originalRequest.meta?.skipAuthRefresh &&
        !originalRequest.url?.includes('/auth/login') &&
        !originalRequest.url?.includes('/auth/refresh')
      ) {
        if (isRefreshing) {
          return new Promise((resolve, reject) => {
            failedQueue.push({ resolve, reject });
          }).then(() => api(originalRequest));
        }

        originalRequest._retry = true;
        isRefreshing = true;

        try {
          await api.post('/auth/refresh');
          processQueue(null);
          return api(originalRequest);
        } catch (refreshError) {
          processQueue(refreshError);
          if (!originalRequest.meta?.skipErrorNotify) {
            Notify.create({
              type: 'negative',
              message: 'Sesión expirada. Inicia sesión nuevamente.',
              position: 'top-right',
            });
          }
          if (router.currentRoute.value.path !== '/auth/login') {
            await router.replace('/auth/login');
          }
          return Promise.reject(
            refreshError instanceof Error ? refreshError : new Error(String(refreshError)),
          );
        } finally {
          isRefreshing = false;
        }
      }

      if (
        error.response &&
        !originalRequest?.meta?.skipErrorNotify &&
        !originalRequest?.url?.includes('/auth/refresh')
      ) {
        const rawMessage = error.response.data?.message;
        const apiMsg = Array.isArray(rawMessage)
          ? rawMessage.join(', ')
          : rawMessage || 'Ocurrió un error inesperado';
        const message = originalRequest?.meta?.errorMsg || apiMsg;

        Notify.create({
          type: error.response.status >= 500 ? 'negative' : 'warning',
          message,
          position: 'top',
        });
      }

      return Promise.reject(error);
    },
  );

  app.config.globalProperties.$axios = axios;
  app.config.globalProperties.$api = api;
});

export { api, axios };
