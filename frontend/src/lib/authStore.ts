import axios from "axios";

export const API_BASE_URL =
  (import.meta.env.VITE_BASE_API_URL as string) || "/api";

export const CSRF_COOKIE_NAME =
  (import.meta.env.VITE_CSRF_COOKIE_NAME as string) || "csrfToken";

export const CSRF_HEADER_NAME =
  (import.meta.env.VITE_CSRF_HEADER_NAME as string) || "X-CSRF-Token";

export const AUTH_ENDPOINTS = {
  login: `${API_BASE_URL}/auth/login`,
  signup: `${API_BASE_URL}/auth/signup`,
  refresh: `${API_BASE_URL}/auth/refresh`,
  logout: `${API_BASE_URL}/auth/logout`,
} as const;

export interface SessionPayload {
  jwtToken?: string;
  role?: string | null;
  name?: string | null;
  username?: string | null;
  userId?: string | number | null;
  id?: string | number | null;
  avatar?: string | null;
}

// ─── Access token & role live in memory ONLY (never in localStorage/sessionStorage) ─
let accessToken: string | null = null;
let userRole: string | null = null;

// Clean up any legacy token or role left in localStorage from older versions
try {
  localStorage.removeItem("token");
  localStorage.removeItem("role");
} catch {
  // Ignore storage access errors
}

export const getAccessToken = (): string | null => accessToken;

export const setAccessToken = (token: string | null): void => {
  accessToken = token;
};

export const getUserRole = (): string | null => userRole;

export const setUserRole = (role: string | null): void => {
  userRole = role;
  if (typeof window !== "undefined") {
    window.dispatchEvent(new Event("authChange"));
  }
};

export const getCsrfToken = (): string | null => {
  if (typeof document === "undefined" || !document.cookie) return null;
  const escapedName = CSRF_COOKIE_NAME.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const match = document.cookie.match(
    new RegExp(`(?:^|;\\s*)${escapedName}=([^;]*)`)
  );
  return match ? decodeURIComponent(match[1]) : null;
};

export const getCsrfHeaders = (): Record<string, string> => {
  const csrf = getCsrfToken();
  return csrf ? { [CSRF_HEADER_NAME]: csrf } : {};
};

export const setSession = (payload: SessionPayload): void => {
  if (payload.jwtToken) {
    accessToken = payload.jwtToken;
  }
  if (payload.role !== undefined) {
    userRole = payload.role;
  }

  // Ensure access token and role are NEVER persisted in localStorage
  try {
    localStorage.removeItem("token");
    localStorage.removeItem("role");
    if (payload.name) localStorage.setItem("name", payload.name);
    if (payload.username) localStorage.setItem("username", payload.username);
    const resolvedId = payload.userId ?? payload.id;
    if (resolvedId !== undefined && resolvedId !== null) {
      localStorage.setItem("userId", String(resolvedId));
    }
    if (payload.avatar) {
      localStorage.setItem("avatar", payload.avatar);
    } else if (payload.avatar === "") {
      localStorage.removeItem("avatar");
    }
  } catch {
    // Ignore storage access errors
  }

  if (typeof window !== "undefined") {
    window.dispatchEvent(new Event("avatarChange"));
    window.dispatchEvent(new Event("authChange"));
  }
};

export const clearSession = (): void => {
  accessToken = null;
  userRole = null;
  try {
    localStorage.removeItem("token");
    localStorage.removeItem("name");
    localStorage.removeItem("role");
    localStorage.removeItem("username");
    localStorage.removeItem("userId");
    localStorage.removeItem("avatar");
  } catch {
    // Ignore storage access errors
  }
  if (typeof window !== "undefined") {
    window.dispatchEvent(new Event("avatarChange"));
    window.dispatchEvent(new Event("authChange"));
  }
};

// ─── Shared Refresh (in-tab promise + cross-tab navigator.locks) ───────────
const REFRESH_LOCK_NAME = "fundme_auth_refresh";
let inFlightRefresh: Promise<string> | null = null;

const executeRefreshRequest = async (): Promise<string> => {
  const { data } = await axios.post(
    AUTH_ENDPOINTS.refresh,
    {},
    {
      withCredentials: true,
      headers: getCsrfHeaders(),
    }
  );

  if (!data?.success || !data?.jwtToken) {
    throw new Error(data?.message || "Refresh failed");
  }

  setSession(data);
  return data.jwtToken as string;
};

/**
 * Refreshes the access token using the HttpOnly refresh cookie + CSRF header.
 * All concurrent callers in the same tab share one promise, and concurrent
 * browser tabs serialize via navigator.locks so they never reuse a rotated token.
 */
export const refreshAccessToken = (): Promise<string> => {
  if (inFlightRefresh) {
    return inFlightRefresh;
  }

  const run = async (): Promise<string> => {
    if (typeof navigator !== "undefined" && navigator.locks?.request) {
      return navigator.locks.request(REFRESH_LOCK_NAME, executeRefreshRequest);
    }
    return executeRefreshRequest();
  };

  inFlightRefresh = run().finally(() => {
    inFlightRefresh = null;
  });

  return inFlightRefresh;
};

export const logoutSession = async (): Promise<void> => {
  try {
    await fetch(AUTH_ENDPOINTS.logout, {
      method: "POST",
      credentials: "include",
      headers: {
        ...getCsrfHeaders(),
      },
    });
  } catch (err) {
    console.error("Logout request failed:", err);
  } finally {
    clearSession();
  }
};
