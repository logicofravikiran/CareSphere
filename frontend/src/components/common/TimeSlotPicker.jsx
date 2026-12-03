import { slotLabel } from '../../utils/scheduling';

/**
 * Grid of bookable time slots. `slots`: [{ time:'09:30', disabled?:boolean, reason?:string }].
 * Booked / past slots stay visible but disabled so staff can see why a time is unavailable.
 */
export default function TimeSlotPicker({ slots, value, onChange, error, label = 'Time slot', required }) {
  return (
    <fieldset>
      <legend className="label">{label}{required && <span className="ml-0.5 text-rose-500" aria-hidden="true">*</span>}</legend>
      <div className="grid grid-cols-3 gap-1.5 sm:grid-cols-4" role="radiogroup" aria-label={label}>
        {slots.map((s) => (
          <button key={s.time} type="button" role="radio" aria-checked={value === s.time} disabled={s.disabled} title={s.disabled ? s.reason : undefined}
            onClick={() => onChange(s.time)}
            className={`rounded-lg border px-2 py-1.5 text-xs font-medium transition-colors ${value === s.time ? 'border-brand bg-brand text-brand-fg' : 'border-line bg-surface text-ink hover:border-brand/50'} ${s.disabled ? 'cursor-not-allowed bg-elevated text-muted line-through opacity-50 hover:border-line' : ''}`}>
            {slotLabel(s.time)}
          </button>
        ))}
      </div>
      {error && <p role="alert" className="mt-1.5 text-xs text-rose-600 dark:text-rose-300">{error}</p>}
      <p className="mt-1.5 text-xs text-muted">Struck-through times are already booked or in the past.</p>
    </fieldset>
  );
}
