import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { snapshot, initData } from '../services/repositories';
import { domain } from '../services/domain';
import { DATA_MODE } from '../services/provider';
import { setApiErrorHandler } from '../services/api/httpClient';
import { buildLookup } from '../utils/selectors';
import { useToast } from './ToastContext';

const DataCtx = createContext(null);

/**
 * Holds the current snapshot of every collection plus the relationship lookup (`L`).
 * All writes go through `actions` (domain services) and then reload the snapshot, so every
 * module — and the dashboard — reflects the change immediately.
 */
export function DataProvider({ children }) {
  const toast = useToast();
  const [db, setDb] = useState(null);
  const [error, setError] = useState(null);

  const load = useCallback(async () => {
    try { setDb(await snapshot()); setError(null); } catch (e) { setError(e); }
  }, []);

  useEffect(() => { setApiErrorHandler((e) => toast.error(e.message, { title: 'Backend request failed' })); }, [toast]);

  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        const res = await initData();
        if (res.status === 'recovered') toast.warning('Saved data was unreadable, so the demo dataset was restored.', { title: 'Data recovered' });
        if (DATA_MODE === 'local') await domain.bills.reconcileStatuses();
        if (alive) await load();
      } catch (e) { if (alive) setError(e); }
    })();
    return () => { alive = false; };
  }, [load, toast]);

  // Keep several open tabs in sync (LocalStorage fires "storage" in the other tabs).
  useEffect(() => {
    const onStorage = (e) => { if (e.key && e.key.startsWith('caresphere:v1:data:')) load(); };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, [load]);

  const L = useMemo(() => (db ? buildLookup(db) : null), [db]);

  const actions = useMemo(() => {
    const out = {};
    for (const [group, fns] of Object.entries(domain)) {
      out[group] = {};
      for (const [name, fn] of Object.entries(fns)) {
        out[group][name] = async (...args) => { const result = await fn(...args); await load(); return result; };
      }
    }
    return out;
  }, [load]);

  const value = useMemo(() => ({ db, L, ready: !!db, error, reload: load, actions, mode: DATA_MODE }), [db, L, error, load, actions]);
  return <DataCtx.Provider value={value}>{children}</DataCtx.Provider>;
}

export const useData = () => useContext(DataCtx);
