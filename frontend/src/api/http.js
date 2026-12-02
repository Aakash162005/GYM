import axios from "axios";

const baseURL = import.meta.env.VITE_API_BASE_URL || "/api/v1";

export const http = axios.create({
  baseURL,
  withCredentials: true,
  headers: {
    Accept: "application/json",
    "Content-Type": "application/json",
  },
});

let accessToken = null;
let refreshRequest = null;
let onSessionExpired = () => {};

export function setAccessToken(token) {
  accessToken = token || null;
}

export function setSessionExpiredHandler(handler) {
  onSessionExpired = handler;
}

function getCsrfToken() {
  const entry = document.cookie
    .split("; ")
    .find((cookie) => cookie.startsWith("csrfToken="));
  return entry ? decodeURIComponent(entry.slice("csrfToken=".length)) : "";
}

function requestId() {
  return globalThis.crypto?.randomUUID?.() || `req-${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

async function refreshAccessToken() {
  if (!refreshRequest) {
    refreshRequest = axios
      .post(`${baseURL}/auth/refresh`, null, {
        withCredentials: true,
        headers: {
          "X-CSRF-Token": getCsrfToken(),
          "X-Request-Id": requestId(),
        },
      })
      .then(({ data }) => {
        const token = data?.data?.accessToken;
        if (!token) {
          throw new Error("The session refresh response did not include an access token.");
        }
        setAccessToken(token);
        return token;
      })
      .finally(() => {
        refreshRequest = null;
      });
  }
  return refreshRequest;
}

http.interceptors.request.use((config) => {
  config.headers["X-Request-Id"] ||= requestId();
  if (accessToken) config.headers.Authorization = `Bearer ${accessToken}`;
  if (config.csrf) config.headers["X-CSRF-Token"] = getCsrfToken();
  return config;
});

http.interceptors.response.use(
  (response) => response,
  async (error) => {
    const config = error.config;
    const isAuthRequest = /\/auth\/(login|register|refresh|logout)$/.test(config?.url || "");
    if (error.response?.status !== 401 || !config || config._retried || isAuthRequest) {
      return Promise.reject(error);
    }

    config._retried = true;
    try {
      const token = await refreshAccessToken();
      config.headers.Authorization = `Bearer ${token}`;
      return http(config);
    } catch (refreshError) {
      setAccessToken(null);
      onSessionExpired();
      return Promise.reject(refreshError);
    }
  },
);

export function getApiError(error) {
  const body = error?.response?.data?.error;
  return {
    message: body?.message || error?.message || "The request could not be completed.",
    code: body?.code || "",
    details: Array.isArray(body?.details) ? body.details : [],
    status: error?.response?.status || 0,
  };
}

export function makeIdempotencyKey() {
  return globalThis.crypto?.randomUUID?.() || `sg-${Date.now()}-${Math.random().toString(16).slice(2)}`;
}
