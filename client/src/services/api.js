import axios from 'axios';

function normalizeApiBaseUrl(rawUrl) {
  const trimmed = typeof rawUrl === 'string' ? rawUrl.trim().replace(/\/+$/, '') : '';
  if (!trimmed) return '/api';
  if (trimmed === '/api' || trimmed.endsWith('/api')) return trimmed;
  return `${trimmed}/api`;
}

function resolveBackendOrigin(apiBaseUrl) {
  if (/^https?:\/\//i.test(apiBaseUrl)) {
    try {
      return new URL(apiBaseUrl).origin;
    } catch {
      return '';
    }
  }
  return '';
}

const API_BASE_URL = normalizeApiBaseUrl(import.meta.env.VITE_API_URL);
const BACKEND_ORIGIN = resolveBackendOrigin(API_BASE_URL);

export function resolveAssetUrl(url) {
  if (!url || typeof url !== 'string') return '';
  const trimmed = url.trim();
  if (!trimmed) return '';
  if (/^(https?:|data:|blob:|\/\/)/i.test(trimmed)) return trimmed;
  if (!BACKEND_ORIGIN) return trimmed;
  return trimmed.startsWith('/') ? `${BACKEND_ORIGIN}${trimmed}` : `${BACKEND_ORIGIN}/${trimmed}`;
}

const api = axios.create({
  baseURL: API_BASE_URL,
});

api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('learnhub_token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      const hasToken = Boolean(localStorage.getItem('learnhub_token'));
      const isAuthEndpoint = error.config?.url?.includes('/auth/');
      if (hasToken && !isAuthEndpoint) {
        localStorage.removeItem('learnhub_token');
        localStorage.removeItem('learnhub_user');
        window.dispatchEvent(new Event('learnhub:unauthorized'));
      }
    }
    return Promise.reject(error);
  }
);

export function getErrorMessage(error, fallback = 'Something went wrong. Please try again.') {
  return error?.response?.data?.message || error?.message || fallback;
}

export default api;
