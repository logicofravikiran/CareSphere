import { Link } from 'react-router-dom';
import { IconButton } from '../common/Tooltip';

/**
 * The one card used for every record type (patients, doctors, rooms, bills…).
 * The title is a stretched link/button so the whole card is clickable with correct semantics,
 * while the action buttons sit above it (z-10) and stay independently focusable.
 */
export default function RecordCard({ to, onClick, avatar, eyebrow, title, subtitle, badges, meta = [], children, footer, actions = [], accent, className = '' }) {
  const stretch = 'outline-none after:absolute after:inset-0 after:rounded-xl focus-visible:after:ring-2 focus-visible:after:ring-brand';
  const heading = to
    ? <Link to={to} className={`${stretch} hover:underline`}>{title}</Link>
    : onClick ? <button type="button" onClick={onClick} className={`${stretch} text-left hover:underline`}>{title}</button> : title;
  return (
    <article className={`card relative flex flex-col p-4 ${to || onClick ? 'card-hover' : ''} ${className}`}>
      {accent && <span aria-hidden="true" className={`absolute inset-y-4 left-0 w-1 rounded-r-full ${accent}`} />}
      <div className="flex items-start gap-3">
        {avatar}
        <div className="min-w-0 flex-1">
          {eyebrow && <p className="eyebrow mb-0.5 truncate">{eyebrow}</p>}
          <h3 className="truncate text-[15px] font-semibold leading-snug">{heading}</h3>
          {subtitle && <p className="mt-0.5 truncate text-sm text-muted">{subtitle}</p>}
        </div>
        {badges && <div className="relative z-10 flex shrink-0 flex-col items-end gap-1">{badges}</div>}
      </div>
      {meta.length > 0 && (
        <ul className="mt-3 space-y-1.5 text-sm">
          {meta.filter(Boolean).map((m, i) => (
            <li key={i} className="flex items-center gap-2 text-muted">
              {m.icon && <m.icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />}
              <span className="min-w-0 truncate">{m.label && <span>{m.label}: </span>}<span className="text-ink">{m.value}</span></span>
            </li>
          ))}
        </ul>
      )}
      {children && <div className="mt-3">{children}</div>}
      {(footer || actions.length > 0) && (
        <div className="mt-4 flex items-center justify-between gap-2 border-t border-line pt-3">
          <div className="relative z-10 min-w-0 text-sm">{footer}</div>
          <div className="flex shrink-0 items-center gap-0.5">{actions.filter(Boolean).map((a) => <IconButton key={a.label} size="sm" {...a} />)}</div>
        </div>
      )}
    </article>
  );
}
