import axios from 'axios';

const LIVE_API_URL = 'https://prime-health.onrender.com/api';
const configured = (import.meta.env.VITE_API_URL || '').trim().replace(/\/+$/, '');
const isLocal = ['localhost', '127.0.0.1'].includes(window.location.hostname);

const baseURL = isLocal
  ? configured || 'http://localhost:3000/api'
  : configured && !/localhost|127\.0\.0\.1/.test(configured)
    ? configured
    : LIVE_API_URL;

const axiosInstance = axios.create({ baseURL, timeout: 90000 });

axiosInstance.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

axiosInstance.interceptors.response.use(
  (response) => response,
  (error) => {
    const isAuthCall = error.config?.url?.startsWith('/auth/');
    if (error.response?.status === 401 && !isAuthCall && localStorage.getItem('token')) {
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      window.location.assign('/login');
    }
    return Promise.reject(error);
  }
);

export const errorMessage = (error, fallback) => {
  if (error.response?.data?.message) return error.response.data.message;
  if (!error.response) return 'Unable to reach the server. Please try again in a moment.';
  return fallback;
};

export default axiosInstance;
