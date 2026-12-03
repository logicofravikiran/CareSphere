import { useEffect, useId, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Search, X } from 'lucide-react';
import { useData } from '../../context/DataContext';
import { globalSearch } from '../../utils/search';

/** Navbar search across patients, doctors, departments, appointments, admissions, bills and prescriptions. */
export default function GlobalSearch() {
  const { L } = useData();
  const navigate = useNavigate();
  const listId = useId();
  const inputRef = useRef(null);
  const rootRef = useRef(null);
  const [q, setQ] = useState('');
  const [open, setOpen] = useState(false);
  const [mobile, setMobile] = useState(false);
  const [active, setActive] = useState(0);

  const groups = useMemo(() => (L && q.trim() ? globalSearch(L, q) : []), [L, q]);
  const flat = useMemo(() => groups.flatMap((g) => g.items.map((it) => ({ ...it, group: g.key }))), [groups]);
  useEffect(() => setActive(0), [q]);

  useEffect(() => {
    const onKey = (e) => {
      const typing = /input|textarea|select/i.test(document.activeElement?.tagName || '');
      if (((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') || (e.key === '/' && !typing)) {
        e.preventDefault(); setMobile(true); setTimeout(() => inputRef.current?.focus(), 0);
      }
    };
    const onDoc = (e) => { if (!rootRef.current?.contains(e.target)) { setOpen(false); } };
    document.addEventListener('keydown', onKey);
    document.addEventListener('mousedown', onDoc);
    return () => { document.removeEventListener('keydown', onKey); document.removeEventListener('mousedown', onDoc); };
  }, []);

  const go = (item) => { navigate(item.to); setQ(''); setOpen(false); setMobile(false); inputRef.current?.blur(); };
  const onKeyDown = (e) => {
    if (e.key === 'ArrowDown') { e.preventDefault(); setActive((i) => Math.min(flat.length - 1, i + 1)); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); setActive((i) => Math.max(0, i - 1)); }
    else if (e.key === 'Enter' && flat[active]) { e.preventDefault(); go(flat[active]); }
    else if (e.key === 'Escape') { setOpen(false); setMobile(false); inputRef.current?.blur(); }
  };

  let idx = -1;
  return (
    <div ref={rootRef} className="flex min-w-0 flex-1 justify-end md:justify-center">
      <button type="button" className="btn-icon md:hidden" aria-label="Open search" onClick={() => { setMobile(true); setTimeout(() => inputRef.current?.focus(), 0); }}><Search className="h-5 w-5" aria-hidden="true" /></button>
      <div className={`${mobile ? 'absolute inset-x-0 top-0 z-40 flex h-16 items-center gap-2 bg-surface px-3' : 'hidden'} md:static md:block md:h-auto md:w-full md:max-w-md md:bg-transparent md:p-0`}>
        <div className="relative w-full">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" aria-hidden="true" />
          <input ref={inputRef} type="search" role="combobox" aria-label="Search CareSphere" aria-expanded={open && q.trim() !== ''} aria-controls={listId} aria-autocomplete="list"
            aria-activedescendant={flat[active] ? `${listId}-${active}` : undefined} autoComplete="off"
            value={q} onChange={(e) => { setQ(e.target.value); setOpen(true); }} onFocus={() => setOpen(true)} onKeyDown={onKeyDown}
            placeholder="Search patients, doctors, bills…" className="input bg-elevated pl-9 pr-14 [&::-webkit-search-cancel-button]:hidden" />
          <kbd className="pointer-events-none absolute right-2.5 top-1/2 hidden -translate-y-1/2 rounded border border-line bg-surface px-1.5 py-0.5 text-[10px] font-medium text-muted lg:block" aria-hidden="true">Ctrl K</kbd>
          {open && q.trim() !== '' && (
            <div id={listId} role="listbox" aria-label="Search results" className="scroll-thin absolute left-0 right-0 top-full z-50 mt-2 max-h-[70vh] overflow-y-auto rounded-xl border border-line bg-surface p-1.5 shadow-pop">
              {groups.length === 0 && <p className="px-3 py-6 text-center text-sm text-muted">No results for “{q.trim()}”.</p>}
              {groups.map((g) => (
                <div key={g.key} role="group" aria-label={g.label} className="py-1">
                  <p className="eyebrow px-3 py-1">{g.label}</p>
                  {g.items.map((it) => {
                    idx += 1; const i = idx;
                    return (
                      <div key={`${g.key}-${it.id}`} id={`${listId}-${i}`} role="option" aria-selected={i === active} onMouseEnter={() => setActive(i)} onMouseDown={(e) => e.preventDefault()} onClick={() => go(it)}
                        className={`cursor-pointer rounded-lg px-3 py-2 ${i === active ? 'bg-elevated' : ''}`}>
                        <p className="truncate text-sm font-medium text-ink">{it.title}</p>
                        <p className="truncate text-xs text-muted">{it.subtitle}</p>
                      </div>
                    );
                  })}
                </div>
              ))}
            </div>
          )}
        </div>
        {mobile && <button type="button" className="btn-icon md:hidden" aria-label="Close search" onClick={() => { setMobile(false); setOpen(false); }}><X className="h-5 w-5" aria-hidden="true" /></button>}
      </div>
    </div>
  );
}
