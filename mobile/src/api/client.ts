import axios from 'axios';
import { storage } from '../utils/storage';

const BASE_URL = 'http://192.168.1.100:8000';  // Will be updated for production

const apiClient = axios.create({
  baseURL: BASE_URL, timeout: 15000,
  headers: { 'Content-Type': 'application/json' },
});

apiClient.interceptors.request.use(async (config) => {
  const token = await storage.getToken();
  if (token) { config.headers.Authorization = `Bearer ${token}`; }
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
