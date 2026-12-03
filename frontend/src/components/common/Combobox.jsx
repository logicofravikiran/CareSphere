import { useEffect, useId, useMemo, useRef, useState } from 'react';
import { Check, ChevronDown, X } from 'lucide-react';
import { Field } from './Fields';

/**
 * Searchable select for long lists (patients, doctors, bills…).
 * options: [{ value, label, sub?, disabled?, note? }]. `value` is the option value or '' (none).
 */
export default function Combobox({ label, required, error, hint, options, value, onChange, placeholder = 'Search…', emptyText = 'No matches', disabled, clearable = false, className }) {
  const listId = useId();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [active, setActive] = useState(0);
  const inputRef = useRef(null);
  const rootRef = useRef(null);
  const selected = options.find((o) => String(o.value) === String(value));

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return q ? options.filter((o) => `${o.label} ${o.sub || ''}`.toLowerCase().includes(q)) : options;
  }, [options, query]);

  useEffect(() => { setActive(0); }, [query, open]);
  useEffect(() => {
    if (!open) return undefined;
    const onDoc = (e) => { if (!rootRef.current?.contains(e.target)) setOpen(false); };
    document.addEventListener('mousedown', onDoc);
    return () => document.removeEventListener('mousedown', onDoc);
  }, [open]);
  useEffect(() => {
    if (open) document.getElementById(`${listId}-${active}`)?.scrollIntoView({ block: 'nearest' });
  }, [active, open, listId]);

  const choose = (o) => { if (o.disabled) return; onChange(o.value); setOpen(false); setQuery(''); };
  const onKeyDown = (e) => {
    if (e.key === 'ArrowDown') { e.preventDefault(); if (!open) setQuery(''); setOpen(true); setActive((i) => Math.min(filtered.length - 1, i + 1)); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); setActive((i) => Math.max(0, i - 1)); }
    else if (e.key === 'Enter' && open) { e.preventDefault(); if (filtered[active]) choose(filtered[active]); }
    else if (e.key === 'Escape' && open) { e.stopPropagation(); e.preventDefault(); setOpen(false); setQuery(''); }
  };

  return (
    <Field label={label} required={required} error={error} hint={hint} className={className}>
      {(p) => (
        <div ref={rootRef} className="relative">
          <input
            {...p} ref={inputRef} type="text" role="combobox" aria-expanded={open} aria-controls={listId} aria-autocomplete="list" autoComplete="off"
            aria-activedescendant={open && filtered[active] ? `${listId}-${active}` : undefined}
            className={`${p.className} pr-16`} disabled={disabled}
            placeholder={selected ? '' : placeholder}
            value={open ? query : selected ? selected.label : ''}
            onClick={() => { if (!open) { setOpen(true); setQuery(''); } }}
            onChange={(e) => { setQuery(e.target.value); setOpen(true); }}
            onKeyDown={onKeyDown}
          />
          <div className="absolute inset-y-0 right-1 flex items-center gap-0.5">
            {clearable && selected && !disabled && (
              <button type="button" className="rounded p-1 text-muted hover:text-ink" aria-label={`Clear ${label || 'selection'}`} onClick={() => { onChange(''); inputRef.current?.focus(); }}><X className="h-4 w-4" aria-hidden="true" /></button>
            )}
            <button type="button" tabIndex={-1} className="rounded p-1 text-muted" aria-label={open ? 'Close options' : 'Show options'} onClick={() => { if (open) setOpen(false); else inputRef.current?.focus(); }} disabled={disabled}>
              <ChevronDown className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
          {open && (
            <ul id={listId} role="listbox" aria-label={label} className="scroll-thin absolute z-30 mt-1 max-h-64 w-full overflow-auto rounded-lg border border-line bg-surface py-1 shadow-pop">
              {filtered.length === 0 && <li className="px-3 py-2.5 text-sm text-muted">{emptyText}</li>}
              {filtered.map((o, i) => (
                <li key={o.value} id={`${listId}-${i}`} role="option" aria-selected={String(o.value) === String(value)} aria-disabled={o.disabled || undefined}
                  onMouseDown={(e) => e.preventDefault()} onClick={() => choose(o)} onMouseEnter={() => setActive(i)}
                  className={`flex cursor-pointer items-center justify-between gap-3 px-3 py-2 text-sm ${i === active ? 'bg-elevated' : ''} ${o.disabled ? 'cursor-not-allowed opacity-50' : ''}`}>
                  <span className="min-w-0">
                    <span className="block truncate text-ink">{o.label}</span>
                    {(o.sub || o.note) && <span className="block truncate text-xs text-muted">{[o.sub, o.note].filter(Boolean).join(' · ')}</span>}
                  </span>
                  {String(o.value) === String(value) && <Check className="h-4 w-4 shrink-0 text-brand-text" aria-hidden="true" />}
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </Field>
  );
}
