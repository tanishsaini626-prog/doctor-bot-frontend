import axios from 'axios';

// One axios instance for the whole app. Configured via VITE_API_URL.
export const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000';

export const TOKEN_KEY = 'medibot-token';
export const USER_KEY = 'medibot-user';

export const getToken = () => localStorage.getItem(TOKEN_KEY);
export const setSession = (token, user) => {
  localStorage.setItem(TOKEN_KEY, token);
  localStorage.setItem(USER_KEY, JSON.stringify(user || {}));
};
export const clearSession = () => {
  localStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem(USER_KEY);
};
export const getUser = () => {
  try { return JSON.parse(localStorage.getItem(USER_KEY) || 'null'); } catch { return null; }
};

const api = axios.create({ baseURL: API_URL });

// Every request carries the login token when available.
api.interceptors.request.use((config) => {
  const token = getToken();
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

let latestQuotaWarning = null;
const quotaWarningListeners = new Set();

export function subscribeQuotaWarning(listener) {
  if (typeof listener !== 'function') return () => {};
  quotaWarningListeners.add(listener);
  if (latestQuotaWarning) listener(latestQuotaWarning);
  return () => quotaWarningListeners.delete(listener);
}

export function clearQuotaWarning() {
  latestQuotaWarning = null;
  quotaWarningListeners.forEach((l) => l(null));
}

export function normalizeApiError(error) {
  if (!error) return { status: 0, code: 'UNKNOWN_ERROR', message: 'An unexpected error occurred.' };
  if (!error.response) {
    return {
      status: 0,
      code: 'NETWORK_ERROR',
      message: 'Cannot connect to MediBot backend. Please ensure the server is running and try again.',
    };
  }
  const status = error.response.status;
  const data = error.response.data || {};
  const code = data.code || `HTTP_${status}`;

  if (status === 402 || code === 'SUBSCRIPTION_INACTIVE') {
    return {
      status,
      code: 'SUBSCRIPTION_INACTIVE',
      message: data.error || 'Your clinic subscription is inactive or expired. Historical data remains readable; renew to resume bookings and edits.',
    };
  }
  if (status === 409 && code === 'QUOTA_EXCEEDED') {
    return {
      status,
      code: 'QUOTA_EXCEEDED',
      message: data.error || 'Monthly plan quota reached. Upgrade your plan to continue.',
      metric: data.metric,
      limit: data.limit,
      usage: data.usage,
    };
  }
  if (status === 429) {
    return {
      status,
      code: 'RATE_LIMITED',
      message: data.error || 'Too many requests. Please wait a moment and try again.',
    };
  }
  if (status === 503) {
    return {
      status,
      code: code || 'SERVICE_UNAVAILABLE',
      message: data.error || 'Service is temporarily unavailable or initializing. Please retry shortly.',
    };
  }
  return {
    status,
    code,
    message: data.error || error.message || 'Request failed. Please try again.',
  };
}

// Automatic 401 handling + structured error normalization across the app.
api.interceptors.response.use(
  (response) => {
    const warning = response.headers?.['x-quota-warning'] || response.headers?.['X-Quota-Warning'];
    if (warning) {
      latestQuotaWarning = warning;
      quotaWarningListeners.forEach((l) => l(warning));
    }
    return response;
  },
  (error) => {
    const isPublicAuthPage = ['/login', '/register', '/onboard', '/'].includes(window.location.pathname);
    if (error.response?.status === 401 && !isPublicAuthPage) {
      clearSession();
      window.location.href = '/login';
    }
    const normalized = normalizeApiError(error);
    error.userMessage = normalized.message;
    error.errorCode = normalized.code;
    if (normalized.code === 'QUOTA_EXCEEDED') {
      error.quotaDetails = {
        metric: normalized.metric,
        limit: normalized.limit,
        usage: normalized.usage,
      };
    }
    return Promise.reject(error);
  }
);

export default api;
