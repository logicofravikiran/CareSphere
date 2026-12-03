import { useCallback, useDeferredValue, useMemo, useState } from 'react';

/**
 * Search + filter + sort + pagination for any list, kept out of the page components.
 * @param {any[]} items
 * @param {{ search?: (item:any)=>string, filters?: Record<string,(item:any, value:any)=>boolean>,
 *           sorters?: Record<string,(a:any,b:any)=>number>, defaultSort?: string, pageSize?: number,
 *           initial?: Record<string,any>, initialQuery?: string }} opts
 */
export function useListView(items, { search, filters = {}, sorters = {}, defaultSort, pageSize = 12, initial = {}, initialQuery = '' } = {}) {
  const [q, setQ] = useState(initialQuery);
  const [f, setF] = useState(initial);
  const [sort, setSortState] = useState(defaultSort);
  const [page, setPage] = useState(1);
  const dq = useDeferredValue(q);

  const filtered = useMemo(() => {
    let rows = items;
    const needle = dq.trim().toLowerCase();
    if (needle && search) rows = rows.filter((x) => search(x).toLowerCase().includes(needle));
    for (const [k, fn] of Object.entries(filters)) {
      const v = f[k];
      if (v !== undefined && v !== '' && v !== 'all' && v !== false) rows = rows.filter((x) => fn(x, v));
    }
    const s = sorters[sort];
    return s ? [...rows].sort(s) : rows;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [items, dq, f, sort]);

  const pages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const current = Math.min(page, pages);
  const pageItems = useMemo(() => filtered.slice((current - 1) * pageSize, current * pageSize), [filtered, current, pageSize]);

  const setQuery = useCallback((v) => { setQ(v); setPage(1); }, []);
  const setFilter = useCallback((k, v) => { setF((x) => ({ ...x, [k]: v })); setPage(1); }, []);
  const setSort = useCallback((v) => { setSortState(v); setPage(1); }, []);
  const clear = useCallback(() => { setQ(''); setF({}); setPage(1); }, []);
  const hasActive = q.trim() !== '' || Object.values(f).some((v) => v !== undefined && v !== '' && v !== 'all' && v !== false);

  return { q, setQuery, filters: f, setFilter, sort, setSort, page: current, setPage, pages, total: filtered.length, filtered, pageItems, pageSize, clear, hasActive };
}
