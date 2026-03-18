import axios from 'axios';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000';

export const api = axios.create({
  baseURL: API_BASE_URL,
  withCredentials: false
});

api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('sgf_token');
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
    const status = error?.response?.status;
    if (status === 401 || status === 403) {
      const currentPath = window.location.pathname + window.location.search;
      localStorage.removeItem('sgf_token');
      localStorage.removeItem('sgf_auth');
      try {
        sessionStorage.setItem('sgf_return_to', currentPath);
      } catch (_) {}
      window.location.href = '/login';
    }
    return Promise.reject(error);
  }
);

