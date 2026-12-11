// One place for the backend address and for sending forms.
// The backend runs on Render (see server/README.md). Its address comes from VITE_API_URL (.env.production for the live
// site); in local development it falls back to http://localhost:8000.
export const API_URL = (
  import.meta.env.VITE_API_URL ||
  (import.meta.env.PROD ? 'https://madhugrains-api.onrender.com/api/v1' : 'http://localhost:8000/api/v1')
).replace(/\/+$/, '');
export const API_ORIGIN = API_URL.replace(/\/api\/v1$/, '');

export const WHATSAPP_NUMBER = '917489254540';
export const whatsappLink = (text) => `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(text)}`;

// Render's free plan puts the server to sleep after 15 idle minutes and it takes about a minute to wake up.
// Pinging it as soon as someone opens the site means it is usually awake by the time they press "Send".
let wakePromise;
export function wakeApi() {
  if (!wakePromise) wakePromise = fetch(`${API_ORIGIN}/health`, { cache: 'no-store' }).catch(() => {});
  return wakePromise;
}

// POST JSON to the backend. Resolves with the reply, or throws an Error with .status (0 = no connection / timeout).
// The long timeout covers a sleeping server waking up.
export async function apiPost(path, body, { timeout = 90000, token } = {}) {
  const ctl = new AbortController();
  const timer = setTimeout(() => ctl.abort(), timeout);
  try {
    const res = await fetch(API_URL + path, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) },
      body: JSON.stringify(body),
      signal: ctl.signal,
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      const err = new Error(typeof data.detail === 'string' ? data.detail : `Request failed (${res.status})`);
      err.status = res.status;
      err.data = data;
      throw err;
    }
    return data;
  } catch (e) {
    if (e.status) throw e;
    const err = new Error('Could not reach the server');
    err.status = 0;
    throw err;
  } finally {
    clearTimeout(timer);
  }
}

// Admin pages: fetch with the saved login token; a 401 sends the person back to the login page.
export function adminFetch(path, options = {}) {
  const token = localStorage.getItem('adminToken');
  return fetch(API_URL + path, { ...options, headers: { ...(options.headers || {}), Authorization: `Bearer ${token}` } });
}
