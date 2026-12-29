import axios from "axios";
import {
  API_BASE_URL,
  AUTH_ENDPOINTS,
  getAccessToken,
  refreshAccessToken,
  clearSession,
} from "./authStore";

/**
 * Centralized Axios instance for all API calls.
 *
 * Features:
 * - Automatically attaches the in-memory Authorization Bearer header
 * - On 401 -> refreshes once via the shared lock-coordinated refresh helper
 * - If refresh succeeds -> retries the original request once with the new token
 * - If refresh fails -> clears session state and redirects to /login
 */
const api = axios.create({
  baseURL: API_BASE_URL,
  withCredentials: true,
});

// ─── Request interceptor ─────────────────────────────────────────────────────
api.interceptors.request.use(
  (config) => {
    const token = getAccessToken();
    if (token) {
      config.headers["Authorization"] = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// ─── Response interceptor ────────────────────────────────────────────────────
api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config;
    const requestUrl: string = originalRequest?.url || "";

    // Never retry refresh/login/signup/logout calls themselves
    const isAuthCall =
      requestUrl.includes("/auth/refresh") ||
      requestUrl.includes("/auth/login") ||
      requestUrl.includes("/auth/signup") ||
      requestUrl.includes("/auth/logout") ||
      requestUrl === AUTH_ENDPOINTS.refresh;

    if (
      error.response?.status === 401 &&
      originalRequest &&
      !originalRequest._retry &&
      !isAuthCall
    ) {
      originalRequest._retry = true;

      try {
        const newToken = await refreshAccessToken();
        api.defaults.headers.common["Authorization"] = `Bearer ${newToken}`;
        originalRequest.headers["Authorization"] = `Bearer ${newToken}`;
        return api(originalRequest);
      } catch (refreshError) {
        clearSession();
        window.location.href = "/login";
        return Promise.reject(refreshError);
      }
    }

    return Promise.reject(error);
  }
);

export default api;
