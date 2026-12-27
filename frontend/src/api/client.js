import axios from 'axios';

const TOKEN_KEY = 'campusswap_jwt';

const api = axios.create({
  baseURL: '/api',
});

// Axios interceptor: attaches JWT to every API call (Slide 4)
api.interceptors.request.use((config) => {
  const token = localStorage.getItem(TOKEN_KEY);
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

export function saveToken(token) {
  if (token) localStorage.setItem(TOKEN_KEY, token);
  else localStorage.removeItem(TOKEN_KEY);
}

export function getToken() {
  return localStorage.getItem(TOKEN_KEY);
}

export default api;
