import { useId } from 'react';
import { AlertCircle } from 'lucide-react';

/** Label + control + hint/error wiring (aria-invalid / aria-describedby handled once, here). */
export function Field({ label, required, error, hint, children, className = '', id }) {
  const auto = useId();
  const fid = id || auto;
  const describedBy = error ? `${fid}-err` : hint ? `${fid}-hint` : undefined;
  const control = typeof children === 'function' ? children({ id: fid, 'aria-invalid': error ? true : undefined, 'aria-describedby': describedBy, className: error ? 'input input-error' : 'input' }) : children;
  return (
    <div className={className}>
      {label && <label htmlFor={fid} className="label">{label}{required && <span className="ml-0.5 text-rose-500" aria-hidden="true">*</span>}{required && <span className="sr-only"> (required)</span>}</label>}
      {control}
      {error ? <p id={`${fid}-err`} role="alert" className="mt-1.5 flex items-start gap-1 text-xs text-rose-600 dark:text-rose-300"><AlertCircle className="mt-px h-3.5 w-3.5 shrink-0" aria-hidden="true" />{error}</p>
        : hint ? <p id={`${fid}-hint`} className="mt-1.5 text-xs text-muted">{hint}</p> : null}
    </div>
  );
}

export function TextField({ label, required, error, hint, className, onChange, ...rest }) {
  return <Field label={label} required={required} error={error} hint={hint} className={className}>{(p) => <input {...p} {...rest} onChange={onChange} />}</Field>;
}

export function TextAreaField({ label, required, error, hint, className, rows = 3, ...rest }) {
  return <Field label={label} required={required} error={error} hint={hint} className={className}>{(p) => <textarea {...p} rows={rows} {...rest} />}</Field>;
}

/** options: [{ value, label, disabled? }] or plain strings */
export function SelectField({ label, required, error, hint, className, options = [], placeholder, ...rest }) {
  return (
    <Field label={label} required={required} error={error} hint={hint} className={className}>
      {(p) => (
        <select {...p} {...rest}>
          {placeholder !== undefined && <option value="">{placeholder}</option>}
          {options.map((o) => { const v = typeof o === 'object' ? o : { value: o, label: o }; return <option key={v.value} value={v.value} disabled={v.disabled}>{v.label}</option>; })}
        </select>
      )}
    </Field>
  );
}

/** Switch-style boolean (e.g. "Active"). Uses a real checkbox for keyboard + screen-reader support. */
export function ToggleField({ label, hint, checked, onChange, name, disabled }) {
  const id = useId();
  return (
    <div className="flex items-start justify-between gap-4 rounded-lg border border-line bg-elevated px-3.5 py-3">
      <div><label htmlFor={id} className="text-sm font-medium text-ink">{label}</label>{hint && <p className="mt-0.5 text-xs text-muted">{hint}</p>}</div>
      <span className="relative mt-0.5 inline-flex h-6 w-11 shrink-0">
        <input id={id} name={name} type="checkbox" role="switch" checked={!!checked} onChange={onChange} disabled={disabled} className="peer absolute inset-0 z-10 h-full w-full cursor-pointer opacity-0 disabled:cursor-not-allowed" />
        <span aria-hidden="true" className="absolute inset-0 rounded-full bg-slate-300 transition-colors peer-checked:bg-brand peer-focus-visible:ring-2 peer-focus-visible:ring-brand peer-focus-visible:ring-offset-2 peer-focus-visible:ring-offset-surface peer-disabled:opacity-50 dark:bg-slate-600" />
        <span aria-hidden="true" className="absolute left-0.5 top-0.5 h-5 w-5 rounded-full bg-white shadow transition-transform peer-checked:translate-x-5" />
      </span>
    </div>
  );
}

export function FormError({ message }) {
  if (!message) return null;
  return (
    <div role="alert" className="mb-4 flex items-start gap-2 rounded-lg border border-rose-300/60 bg-rose-50 px-3.5 py-3 text-sm text-rose-800 dark:border-rose-400/30 dark:bg-rose-500/10 dark:text-rose-200">
      <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" /><span>{message}</span>
    </div>
  );
}

/** Generic labelled text/number with unit prefix, used for money fields. */
export function MoneyField({ label, required, error, hint, className, ...rest }) {
  return (
    <Field label={label} required={required} error={error} hint={hint} className={className}>
      {(p) => (
        <div className="relative">
          <span aria-hidden="true" className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-sm text-muted">₹</span>
          <input {...p} {...rest} type="number" inputMode="decimal" min="0" step="0.01" className={`${p.className} pl-7`} />
        </div>
      )}
    </Field>
  );
}
