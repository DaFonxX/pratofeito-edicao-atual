import { API_ORIGIN } from './env.js';
import { getToken, isNative, setToken } from './native.js';

export class ApiError extends Error {
  constructor(status, code, details = {}) {
    super(code);
    this.status = status;
    this.code = code;
    this.details = details;
  }
  get fields() { return this.details.fields ?? {}; }
}

let csrfToken = null;
let onUnauthenticated = () => {};
const app = isNative();
const SIGN_OUT_PATHS = new Set(['/auth/logout', '/account/delete']);

export const setCsrfToken = (token) => { if (token) csrfToken = token; };
export const setUnauthenticatedHandler = (fn) => { onUnauthenticated = fn; };
export const apiUrl = (path) => `${API_ORIGIN}/api${path}`;

function baseHeaders() {
  const headers = { Accept: 'application/json' };
  if (app) {
    headers['X-PF-Client'] = 'app';
    const token = getToken();
    if (token) headers.Authorization = `Bearer ${token}`;
  }
  return headers;
}

const credentials = app ? 'omit' : 'same-origin';

export function fetchWithAuth(url, init = {}) {
  const target = url.startsWith('/api/') ? `${API_ORIGIN}${url}` : url;
  return fetch(target, { ...init, headers: { ...baseHeaders(), ...(init.headers ?? {}) }, credentials });
}

async function refreshCsrf() {
  const res = await fetch(apiUrl('/session'), { credentials, headers: baseHeaders() });
  const payload = await res.json();
  csrfToken = payload.data.csrfToken;
  return payload.data;
}

export async function api(path, { method = 'GET', body, signal, retry = true } = {}) {
  const headers = baseHeaders();
  if (method !== 'GET') {
    headers['Content-Type'] = 'application/json';
    if (!app) {
      if (!csrfToken) await refreshCsrf();
      headers['X-CSRF-Token'] = csrfToken;
    }
  }
  let res;
  try {
    res = await fetch(apiUrl(path), {
      method,
      headers,
      body: body === undefined ? undefined : JSON.stringify(body),
      credentials,
      signal,
    });
  } catch (err) {
    if (err?.name === 'AbortError') throw err;
    throw new ApiError(0, navigator.onLine === false ? 'OFFLINE' : 'NETWORK');
  }
  let payload = null;
  try { payload = await res.json(); } catch {}

  if (app && SIGN_OUT_PATHS.has(path) && method !== 'GET' && (res.ok || res.status === 401)) setToken('');

  if (res.ok) {
    if (payload?.data?.csrfToken) csrfToken = payload.data.csrfToken;
    if (app && payload?.data?.token) {
      setToken(payload.data.token);
      delete payload.data.token;
    }
    return payload?.data;
  }
  const error = payload?.error ?? {};
  const code = error.code ?? (res.status >= 500 ? 'INTERNAL' : 'BAD_REQUEST');
  if (code === 'CSRF_FAILED' && retry && !app) {
    await refreshCsrf();
    return api(path, { method, body, signal, retry: false });
  }
  if (res.status === 401) {
    if (app && getToken()) setToken('');
    onUnauthenticated();
  }
  const { code: _code, ...details } = error;
  throw new ApiError(res.status, code, details);
}

export const get = (path, opts) => api(path, { ...opts, method: 'GET' });
export const post = (path, body, opts) => api(path, { ...opts, method: 'POST', body: body ?? {} });
export const patch = (path, body, opts) => api(path, { ...opts, method: 'PATCH', body });
export const del = (path, opts) => api(path, { ...opts, method: 'DELETE' });
export { refreshCsrf };
