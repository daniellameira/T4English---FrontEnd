import axios from 'axios';

export const api = axios.create({
  baseURL: 'http://localhost:5282/api',
});

// Anexa o token JWT armazenado em todas as requisições
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('@T4English:token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Trata erro de token expirado ou inválido
api.interceptors.response.use(
  (response) => response,
  (error) => {
    const requestUrl = error.config?.url
      ?.split('?')[0]
      .replace(/\/+$/, '')
      .toLowerCase();
    const isLoginRequest = requestUrl?.endsWith('/auth/login') ?? false;
    const isLoginPage =
      window.location.pathname.replace(/\/+$/, '').toLowerCase() === '/login';

    if (error.response?.status === 401 && !isLoginRequest && !isLoginPage) {
      localStorage.removeItem('@T4English:token');
      localStorage.removeItem('@T4English:user');
      window.location.href = '/login';
    }
    return Promise.reject(error);
  }
);