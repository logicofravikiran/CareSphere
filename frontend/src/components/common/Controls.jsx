import { useEffect, useRef, useState } from 'react';
import { Search, X, ChevronDown } from 'lucide-react';

export function SearchInput({ value, onChange, placeholder = 'Search…', label = 'Search', className = '' }) {
  return (
    <div className={`relative min-w-0 ${className}`}>
      <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" aria-hidden="true" />
      <input type="search" role="searchbox" aria-label={label} value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder}
        className="input pl-9 pr-8 [&::-webkit-search-cancel-button]:hidden" />
      {value && (
        <button type="button" onClick={() => onChange('')} className="absolute right-2 top-1/2 -translate-y-1/2 rounded p-0.5 text-muted hover:text-ink" aria-label="Clear search"><X className="h-4 w-4" aria-hidden="true" /></button>
      )}
    </div>
  );
}

/** Compact filter dropdown. options: strings or { value, label }. The first entry is the "all" choice. */
export function FilterSelect({ label, value, onChange, options, allLabel, className = '' }) {
  return (
    <label className={`block ${className}`}>
      <span className="sr-only">{label}</span>
      <select aria-label={label} value={value ?? ''} onChange={(e) => onChange(e.target.value)} className="input w-full sm:w-auto">
        <option value="">{allLabel || `All ${label.toLowerCase()}`}</option>
        {options.map((o) => { const v = typeof o === 'object' ? o : { value: o, label: o }; return <option key={v.value} value={v.value}>{v.label}</option>; })}
      </select>
    </label>
  );
}

export function DateRange({ from, to, onFrom, onTo, label = 'Date' }) {
  return (
    <div className="flex items-center gap-1.5" role="group" aria-label={`${label} range`}>
      <input type="date" aria-label={`${label} from`} value={from || ''} max={to || undefined} onChange={(e) => onFrom(e.target.value)} className="input w-auto" />
      <span className="text-xs text-muted" aria-hidden="true">to</span>
      <input type="date" aria-label={`${label} to`} value={to || ''} min={from || undefined} onChange={(e) => onTo(e.target.value)} className="input w-auto" />
    </div>
  );
}

/** Wrapper for the search + filters row of a list page. */
export function Toolbar({ children, onClear, hasActive, summary }) {
  return (
    <div className="mb-5 space-y-2">
      <div className="flex flex-col gap-2 lg:flex-row lg:flex-wrap lg:items-center">{children}</div>
      {(hasActive || summary) && (
        <div className="flex items-center gap-3 text-xs text-muted">
          {summary && <span aria-live="polite">{summary}</span>}
          {hasActive && onClear && <button type="button" onClick={onClear} className="link inline-flex items-center gap-1"><X className="h-3 w-3" aria-hidden="true" />Clear filters</button>}
        </div>
      )}
    </div>
  );
}

/** Segmented control, e.g. Cards | Calendar | List. */
export function Segmented({ options, value, onChange, label }) {
  return (
    <div role="radiogroup" aria-label={label} className="inline-flex rounded-lg border border-line bg-surface p-0.5">
      {options.map((o) => (
        <button key={o.value} type="button" role="radio" aria-checked={value === o.value} onClick={() => onChange(o.value)}
          className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-sm font-medium transition-colors ${value === o.value ? 'bg-brand text-brand-fg shadow-sm' : 'text-muted hover:text-ink'}`}>
          {o.icon && <o.icon className="h-4 w-4" aria-hidden="true" />}<span className={o.hideLabel ? 'sr-only sm:not-sr-only' : ''}>{o.label}</span>
        </button>
      ))}
    </div>
  );
}

export function Tabs({ tabs, active, onChange, label = 'Sections' }) {
  const refs = useRef({});
  const onKey = (e, i) => {
    const n = tabs.length;
    const go = (j) => { e.preventDefault(); onChange(tabs[j].id); refs.current[tabs[j].id]?.focus(); };
    if (e.key === 'ArrowRight') go((i + 1) % n);
    else if (e.key === 'ArrowLeft') go((i - 1 + n) % n);
    else if (e.key === 'Home') go(0);
    else if (e.key === 'End') go(n - 1);
  };
  return (
    <div role="tablist" aria-label={label} className="scroll-thin -mx-4 flex gap-1 overflow-x-auto border-b border-line px-4 sm:mx-0 sm:px-0">
      {tabs.map((t, i) => (
        <button key={t.id} ref={(el) => { refs.current[t.id] = el; }} role="tab" id={`tab-${t.id}`} aria-selected={active === t.id} aria-controls={`panel-${t.id}`} tabIndex={active === t.id ? 0 : -1}
          onClick={() => onChange(t.id)} onKeyDown={(e) => onKey(e, i)}
          className={`-mb-px inline-flex shrink-0 items-center gap-2 border-b-2 px-3.5 py-2.5 text-sm font-medium transition-colors ${active === t.id ? 'border-brand text-brand-text' : 'border-transparent text-muted hover:text-ink'}`}>
          {t.icon && <t.icon className="h-4 w-4" aria-hidden="true" />}{t.label}
          {t.count != null && <span className="rounded-full bg-elevated px-1.5 py-px text-[11px] font-semibold text-muted">{t.count}</span>}
        </button>
      ))}
    </div>
  );
}

/** Click-outside / Escape dismissible popover (profile menu, notifications, quick actions). */
export function Dropdown({ trigger, label, children, align = 'right', buttonClass = 'btn-icon', panelClass = 'w-64', onOpenChange }) {
  const [open, setOpen] = useState(false);
  const ref = useRef(null);
  const set = (v) => { setOpen(v); onOpenChange?.(v); };
  useEffect(() => {
    if (!open) return undefined;
    const onDoc = (e) => { if (!ref.current?.contains(e.target)) set(false); };
    const onKey = (e) => { if (e.key === 'Escape') set(false); };
    document.addEventListener('mousedown', onDoc);
    document.addEventListener('keydown', onKey);
    return () => { document.removeEventListener('mousedown', onDoc); document.removeEventListener('keydown', onKey); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);
  return (
    <div ref={ref} className="relative">
      <button type="button" className={buttonClass} aria-haspopup="true" aria-expanded={open} aria-label={label} onClick={() => set(!open)}>{trigger}</button>
      {open && (
        <div className={`anim-pop absolute z-50 mt-2 rounded-xl border border-line bg-surface p-1.5 shadow-pop ${align === 'right' ? 'right-0' : 'left-0'} ${panelClass}`}>
          {typeof children === 'function' ? children({ close: () => set(false) }) : children}
        </div>
      )}
    </div>
  );
}

export const Caret = () => <ChevronDown className="h-4 w-4" aria-hidden="true" />;
