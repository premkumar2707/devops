import axios from 'axios';
import { io } from 'socket.io-client';

const api = axios.create({
  baseURL: '/api/v1',
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('examnexus_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config;
    if (error.response?.status === 401 && !originalRequest._retry && !originalRequest.url?.includes('/auth/')) {
      originalRequest._retry = true;
      const refreshToken = localStorage.getItem('examnexus_refresh_token');
      if (refreshToken) {
        try {
          const res = await axios.post('/api/v1/auth/refresh', { refreshToken });
          localStorage.setItem('examnexus_token', res.data.token);
          originalRequest.headers.Authorization = `Bearer ${res.data.token}`;
          return api(originalRequest);
        } catch {
          localStorage.removeItem('examnexus_token');
          localStorage.removeItem('examnexus_refresh_token');
          localStorage.removeItem('examnexus_user');
        }
      }
    }
    return Promise.reject(error);
  }
);

let socketInstance = null;

export function getSocket() {
  if (!socketInstance) {
    socketInstance = io('/', { path: '/socket.io', transports: ['websocket', 'polling'] });
  }
  return socketInstance;
}

export default api;
