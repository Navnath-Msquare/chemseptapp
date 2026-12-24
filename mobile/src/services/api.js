import axios from 'axios';
import { DEFAULT_API_URL, getDefaultApiUrl } from '../config/constants';
import { storage } from './storage';

export const getApiBaseUrl = async () => {
  try {
    const customUrl = await storage.getItem('custom_api_url');
    return customUrl || getDefaultApiUrl();
  } catch {
    return getDefaultApiUrl();
  }
};

export const setCustomApiUrl = async (url) => {
  const cleaned = url ? url.trim().replace(/\/+$/, '') : '';
  if (!cleaned) {
    await storage.deleteItem('custom_api_url');
  } else {
    await storage.setItem('custom_api_url', cleaned);
  }
};

const api = axios.create({
  baseURL: DEFAULT_API_URL,
  timeout: 45000,
  headers: {
    'Content-Type': 'application/json',
  },
});

api.interceptors.request.use(async (config) => {
  try {
    if (config.headers?.['X-Use-Default-Url']) {
      delete config.headers['X-Use-Default-Url'];
    } else {
      const activeUrl = await getApiBaseUrl();
      config.baseURL = activeUrl;
    }

    const token = await storage.getItem('access_token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
  } catch (err) {
    console.warn('Error reading token for request', err);
  }
  return config;
}, (error) => {
  return Promise.reject(error);
});

export default api;
