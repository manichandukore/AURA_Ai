import axios, { AxiosInstance, AxiosRequestConfig, AxiosResponse } from 'axios';

const BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000';
export const USE_MOCK_API = import.meta.env.VITE_USE_MOCK_API !== 'false';

// Real Axios instance for FastAPI backend connection
export const apiClient: AxiosInstance = axios.create({
  baseURL: BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
  withCredentials: true,
  timeout: 15000,
});

// Helper for dev auto-login when token is missing or expired
let authPromise: Promise<string | null> | null = null;
const performDevLogin = async (): Promise<string | null> => {
  if (authPromise) return authPromise;
  authPromise = (async () => {
    try {
      const res = await axios.post(`${BASE_URL}/api/v1/auth/login`, {
        identifier: 'senior@example.com',
        password: 'Demo-Only-Change-Me!',
      });
      const token = res.data?.token || res.data?.accessToken;
      if (token) {
        localStorage.setItem('senior_sathi_auth_token', token);
        if (res.data?.user) {
          localStorage.setItem('senior_sathi_current_user', JSON.stringify(res.data.user));
        }
        return token;
      }
    } catch (e) {
      // Backend might be offline or starting up
    } finally {
      authPromise = null;
    }
    return null;
  })();
  return authPromise;
};

apiClient.interceptors.request.use(
  async (config) => {
    let token = localStorage.getItem('senior_sathi_auth_token');
    if (!token && !config.url?.includes('/auth/login')) {
      token = await performDevLogin();
    }
    if (token && config.headers) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

apiClient.interceptors.response.use(
  (response: AxiosResponse) => response,
  async (error) => {
    const originalRequest = error.config;
    if (
      error.response?.status === 401 &&
      originalRequest &&
      !originalRequest._retry &&
      !originalRequest.url?.includes('/auth/login')
    ) {
      originalRequest._retry = true;
      localStorage.removeItem('senior_sathi_auth_token');
      const newToken = await performDevLogin();
      if (newToken) {
        originalRequest.headers = originalRequest.headers || {};
        originalRequest.headers.Authorization = `Bearer ${newToken}`;
        return axios(originalRequest);
      }
    }
    return Promise.reject(error);
  }
);

// Helper for simulating async mock delays realistically (200-400ms)
export const mockDelay = <T>(data: T, delayMs = 250): Promise<T> => {
  return new Promise((resolve) => setTimeout(() => resolve(data), delayMs));
};

