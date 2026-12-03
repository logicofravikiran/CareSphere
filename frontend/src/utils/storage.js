// The ONLY module that touches window.localStorage. Everything is namespaced, JSON-safe and
// wrapped so a blocked/full/corrupt store can never crash the app.
const PREFIX = 'caresphere:v1:';

function backend() {
  try { return typeof localStorage !== 'undefined' ? localStorage : null; } catch { return null; }
}

export const storage = {
  get(key, fallback = null) {
    const ls = backend();
    if (!ls) return fallback;
    try {
      const raw = ls.getItem(PREFIX + key);
      return raw == null ? fallback : JSON.parse(raw);
    } catch (e) {
      console.warn(`[storage] "${key}" is unreadable and will be ignored.`, e);
      return fallback;
    }
  },
  set(key, value) {
    const ls = backend();
    if (!ls) return false;
    try { ls.setItem(PREFIX + key, JSON.stringify(value)); return true; } catch (e) {
      console.error(`[storage] Could not save "${key}" (storage full or blocked).`, e);
      return false;
    }
  },
  remove(key) { try { backend()?.removeItem(PREFIX + key); } catch { /* ignore */ } },
  /** Remove every key that starts with the given sub-prefix (e.g. "data:"). */
  removeByPrefix(sub) {
    const ls = backend(); if (!ls) return;
    try {
      Object.keys(ls).filter((k) => k.startsWith(PREFIX + sub)).forEach((k) => ls.removeItem(k));
    } catch { /* ignore */ }
  },
  estimateBytes(sub = 'data:') {
    const ls = backend(); if (!ls) return 0;
    try { return Object.keys(ls).filter((k) => k.startsWith(PREFIX + sub)).reduce((n, k) => n + (ls.getItem(k)?.length || 0), 0); } catch { return 0; }
  },
};

export const prefs = {
  read: () => storage.get('prefs', {}) || {},
  get: (k, d) => (prefs.read()[k] ?? d),
  set: (k, v) => storage.set('prefs', { ...prefs.read(), [k]: v }),
};
