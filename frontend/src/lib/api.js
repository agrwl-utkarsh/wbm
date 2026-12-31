const rawApiUrl = (import.meta.env.VITE_API_URL || '').replace(/\/$/, '');
const rawWsUrl = (import.meta.env.VITE_WS_URL || '').replace(/\/$/, '');

const API_BASE = rawApiUrl ? `${rawApiUrl}/api` : '/api';
const WS_BASE = rawWsUrl
  ? `${rawWsUrl}/ws`
  : `${window.location.protocol === 'https:' ? 'wss' : 'ws'}://${window.location.host}/ws`;

function getToken() {
  return localStorage.getItem('wbm_token');
}

function setToken(token) {
  localStorage.setItem('wbm_token', token);
}

function clearToken() {
  localStorage.removeItem('wbm_token');
}

function formatError(err) {
  if (Array.isArray(err)) {
    return err.map(e => {
      if (typeof e === 'string') return e;
      if (e.msg) return `${e.loc?.join('.')}: ${e.msg}`;
      return JSON.stringify(e);
    }).join('; ');
  }
  if (typeof err === 'object' && err !== null) {
    if (err.detail) return formatError(err.detail);
    if (err.message) return err.message;
    return JSON.stringify(err);
  }
  return String(err);
}

async function request(path, options = {}) {
  const token = getToken();
  const headers = {
    ...(token && { Authorization: `Bearer ${token}` }),
    ...options.headers,
  };

  // Don't set Content-Type for FormData (browser sets it with boundary)
  const isFormData = options.body instanceof FormData;
  if (!isFormData && !headers['Content-Type']) {
    headers['Content-Type'] = 'application/json';
  }

  const res = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers,
  });

  if (res.status === 401) {
    clearToken();
    window.location.href = '/login';
    throw new Error('Unauthorized');
  }

  if (!res.ok) {
    const err = await res.json().catch(() => ({ detail: res.statusText }));
    throw new Error(formatError(err.detail));
  }

  if (res.status === 204) return null;
  return res.json();
}

export const api = {
  auth: {
    register: (data) => request('/auth/register', { method: 'POST', body: JSON.stringify(data) }),
    login: (data) => {
      const form = new URLSearchParams();
      form.append('username', data.username);
      form.append('password', data.password);
      return request('/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: form.toString(),
      });
    },
    me: () => request('/auth/me'),
  },
  contacts: {
    upload: (file) => {
      const form = new FormData();
      form.append('file', file);
      return request('/contacts/upload', {
        method: 'POST',
        headers: { Authorization: `Bearer ${getToken()}` },
        body: form,
      });
    },
    list: (params = {}) => {
      const q = new URLSearchParams(params).toString();
      return request(`/contacts?${q}`);
    },
    delete: (id) => request(`/contacts/${id}`, { method: 'DELETE' }),
  },
  campaigns: {
    create: (data) => request('/campaigns', { method: 'POST', body: JSON.stringify(data) }),
    list: (params = {}) => {
      const q = new URLSearchParams(params).toString();
      return request(`/campaigns?${q}`);
    },
    get: (id) => request(`/campaigns/${id}`),
    start: (id) => request(`/campaigns/${id}/start`, { method: 'POST' }),
    pause: (id) => request(`/campaigns/${id}/pause`, { method: 'POST' }),
    resume: (id) => request(`/campaigns/${id}/resume`, { method: 'POST' }),
    stop: (id) => request(`/campaigns/${id}/stop`, { method: 'POST' }),
    retryFailed: (id) => request(`/campaigns/${id}/retry-failed`, { method: 'POST' }),
    logs: (id, params = {}) => {
      const q = new URLSearchParams(params).toString();
      return request(`/campaigns/${id}/logs?${q}`);
    },
    export: (id) => {
      const token = getToken();
      return fetch(`${API_BASE}/campaigns/${id}/export`, {
        headers: { Authorization: `Bearer ${token}` },
      }).then(r => r.blob());
    },
  },
};

export function createWS(path) {
  const token = getToken();
  const ws = new WebSocket(`${WS_BASE}${path}?token=${token}`);
  return ws;
}

export function setAuthToken(token) {
  setToken(token);
}

export function clearAuthToken() {
  clearToken();
}

export function isAuthenticated() {
  return !!getToken();
}