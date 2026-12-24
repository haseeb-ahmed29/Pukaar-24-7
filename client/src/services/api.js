const API_BASE = import.meta.env.VITE_API_BASE_URL || '/api';

export function getPortalToken(portal = null) {
  const path = window.location.pathname;
  const activePortal = portal || (path.startsWith('/admin') ? 'admin' : 'citizen');
  return sessionStorage.getItem(`pukaar247_token_${activePortal}`) || '';
}

export async function apiFetch(path, options = {}) {
  const { timeoutMs = 10000, portal = null, ...fetchOpts } = options;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  const isFormData = fetchOpts.body instanceof FormData;
  const token = getPortalToken(portal);
  const headers = {
    ...(isFormData ? {} : { 'Content-Type': 'application/json' }),
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...(fetchOpts.headers || {}),
  };

  try {
    const res = await fetch(`${API_BASE}${path}`, {
      ...fetchOpts,
      headers,
      signal: controller.signal,
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      throw new Error(data.error || `Request failed (${res.status})`);
    }
    return data;
  } finally {
    clearTimeout(timer);
  }
}

export function getApiBase() {
  return API_BASE;
}
