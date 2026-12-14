import axios from 'axios';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:4000/api';

export const resolveMediaUrl = (url?: string | null): string | undefined => {
  if (!url) return undefined;
  return new URL(url, new URL(API_URL, window.location.origin)).toString();
};

export const api = axios.create({
  baseURL: API_URL,
  withCredentials: true,
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('skillmap-access-token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config;
    if (error.response?.status === 401 && !originalRequest._retry) {
      originalRequest._retry = true;
      const refreshToken = localStorage.getItem('skillmap-refresh-token');
      if (refreshToken) {
        try {
          const res = await axios.post(`${API_URL}/auth/refresh`, { refreshToken });
          localStorage.setItem('skillmap-access-token', res.data.accessToken);
          localStorage.setItem('skillmap-refresh-token', res.data.refreshToken);
          originalRequest.headers.Authorization = `Bearer ${res.data.accessToken}`;
          return api(originalRequest);
        } catch {
          localStorage.removeItem('skillmap-access-token');
          localStorage.removeItem('skillmap-refresh-token');
          window.location.href = '/login';
        }
      }
    }
    return Promise.reject(error);
  },
);
