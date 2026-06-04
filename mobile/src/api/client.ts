import axios from 'axios';
import { storage } from '../utils/storage';

import { Platform } from 'react-native';

const BASE_URL = Platform.select({
  web: 'http://localhost:8000',
  default: 'http://192.168.1.100:8000',
});

const apiClient = axios.create({
  baseURL: BASE_URL, timeout: 15000,
  headers: { 'Content-Type': 'application/json' },
});

apiClient.interceptors.request.use(async (config) => {
  try {
    const token = await storage.getToken();
    if (token) { config.headers.Authorization = `Bearer ${token}`; }
  } catch (e) {
    console.warn('[API] Failed to get token:', e);
  }
  return config;
});

apiClient.interceptors.response.use(
  (response) => response,
  async (error) => {
    if (error.response?.status === 401) { await storage.clear(); }
    return Promise.reject(error);
  }
);

export default apiClient;
