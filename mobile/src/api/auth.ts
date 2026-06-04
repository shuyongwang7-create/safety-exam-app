import apiClient from './client';
import type { TokenResponse } from '../types';

export const authApi = {
  async register(phone: string, password: string, nickname: string) {
    const { data } = await apiClient.post<TokenResponse>('/auth/register', { phone, password, nickname });
    return data;
  },
  async login(phone: string, password: string) {
    const { data } = await apiClient.post<TokenResponse>('/auth/login', { phone, password });
    return data;
  },
};
