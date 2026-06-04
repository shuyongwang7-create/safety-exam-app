import { create } from 'zustand';
import { authApi } from '../api/auth';
import { storage } from '../utils/storage';

interface AuthState {
  isLoggedIn: boolean; userId: number | null; nickname: string; loading: boolean;
  login: (phone: string, password: string) => Promise<void>;
  register: (phone: string, password: string, nickname: string) => Promise<void>;
  logout: () => Promise<void>;
  restoreSession: () => Promise<void>;
}

export const useAuthStore = create<AuthState>((set) => ({
  isLoggedIn: false, userId: null, nickname: '', loading: false,

  login: async (phone, password) => {
    set({ loading: true });
    try {
      const res = await authApi.login(phone, password);
      await storage.setToken(res.access_token);
      await storage.setUser({ id: res.user_id, nickname: res.nickname });
      set({ isLoggedIn: true, userId: res.user_id, nickname: res.nickname });
    } finally { set({ loading: false }); }
  },

  register: async (phone, password, nickname) => {
    set({ loading: true });
    try {
      const res = await authApi.register(phone, password, nickname);
      await storage.setToken(res.access_token);
      await storage.setUser({ id: res.user_id, nickname: res.nickname });
      set({ isLoggedIn: true, userId: res.user_id, nickname: res.nickname });
    } finally { set({ loading: false }); }
  },

  logout: async () => {
    await storage.clear();
    set({ isLoggedIn: false, userId: null, nickname: '' });
  },

  restoreSession: async () => {
    const token = await storage.getToken();
    const user = await storage.getUser<{ id: number; nickname: string }>();
    if (token && user) { set({ isLoggedIn: true, userId: user.id, nickname: user.nickname }); }
  },
}));
