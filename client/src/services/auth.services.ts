import { api } from '@/boot/axios';
import type { LoginDto, LoginResponse, UserData } from '@/types/auth';

export const AuthService = {
  async login(data: LoginDto): Promise<UserData> {
    const response = await api.post<LoginResponse>('/auth/login', data, {
      meta: {
        successMsg: '¡Bienvenido!',
      },
    });
    return response.data.user;
  },

  async logout(): Promise<void> {
    await api.post(
      '/auth/logout',
      {},
      {
        meta: {
          successMsg: 'Sesión cerrada correctamente',
        },
      },
    );
  },

  async me(): Promise<UserData> {
    const response = await api.get<UserData>('/auth/me', {
      meta: {
        skipErrorNotify: true,
        skipAuthRefresh: true,
      },
    });
    return response.data;
  },
};
