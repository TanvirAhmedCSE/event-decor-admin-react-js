// export const BASE = import.meta.env.VITE_API_URL || 'https://event-decor-backend-nestjs.onrender.com';

export const BASE = import.meta.env.VITE_API_URL || 'https://event-decor-backend.onrender.com';

export const session = {
  get: () => { try { return JSON.parse(localStorage.getItem('admin_session')); } catch { return null; } },
  set: (s) => localStorage.setItem('admin_session', JSON.stringify(s)),
  clear: () => localStorage.removeItem('admin_session'),
};

export async function api(path, { method = 'GET', body } = {}) {
  const token = session.get()?.token;
  const isForm = body instanceof FormData;
  const res = await fetch(`${BASE}/api${path}`, {
    method,
    headers: { ...(token && { Authorization: `Bearer ${token}` }), ...(body && !isForm && { 'Content-Type': 'application/json' }) },
    body: body && (isForm ? body : JSON.stringify(body)),
  });
  const data = await res.json().catch(() => ({}));
  if (res.status === 401 && token) { session.clear(); location.reload(); }
  if (!res.ok) throw new Error(data.message || `Request failed (${res.status})`);
  return data;
}
