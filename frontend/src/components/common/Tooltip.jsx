import { useCallback, useEffect, useId, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Link } from 'react-router-dom';

/** Portal-based tooltip so it is never clipped by scroll containers (sidebar, drawers). Shows on hover and keyboard focus. */
export function Tooltip({ label, side = 'top', children, className = '' }) {
  const ref = useRef(null);
  const id = useId();
  const [rect, setRect] = useState(null);
  const show = useCallback(() => { if (ref.current) setRect(ref.current.getBoundingClientRect()); }, []);
  const hide = useCallback(() => setRect(null), []);
  useEffect(() => {
    if (!rect) return undefined;
    const onKey = (e) => e.key === 'Escape' && hide();
    window.addEventListener('scroll', hide, true);
    window.addEventListener('keydown', onKey);
    return () => { window.removeEventListener('scroll', hide, true); window.removeEventListener('keydown', onKey); };
  }, [rect, hide]);

  let style = null;
  if (rect) {
    if (side === 'right') style = { left: rect.right + 10, top: rect.top + rect.height / 2, transform: 'translateY(-50%)' };
    else if (side === 'bottom') style = { left: rect.left + rect.width / 2, top: rect.bottom + 8, transform: 'translateX(-50%)' };
    else style = { left: rect.left + rect.width / 2, top: rect.top - 8, transform: 'translate(-50%, -100%)' };
  }
  return (
    <span ref={ref} className={`inline-flex ${className}`} onMouseEnter={show} onMouseLeave={hide} onFocus={show} onBlur={hide} aria-describedby={rect ? id : undefined}>
      {children}
      {rect && createPortal(
        <span id={id} role="tooltip" style={style} className="no-print pointer-events-none fixed z-[120] max-w-[16rem] rounded-md bg-slate-900 px-2 py-1 text-xs font-medium text-white shadow-pop dark:bg-slate-100 dark:text-slate-900">
          {label}
        </span>, document.body)}
    </span>
  );
}

const TONES = {
  default: 'text-muted hover:bg-elevated hover:text-ink',
  brand: 'text-brand-text hover:bg-brand-soft',
  danger: 'text-rose-600 hover:bg-rose-50 dark:text-rose-300 dark:hover:bg-rose-500/10',
  success: 'text-emerald-600 hover:bg-emerald-50 dark:text-emerald-300 dark:hover:bg-emerald-500/10',
  warning: 'text-amber-600 hover:bg-amber-50 dark:text-amber-300 dark:hover:bg-amber-500/10',
};

/** Icon-only action: always has an aria-label and a tooltip. Renders a Link when `to` is given. */
export function IconButton({ label, icon: Icon, onClick, to, tone = 'default', size = 'md', disabled, className = '', side, type = 'button' }) {
  const cls = `relative z-10 inline-flex items-center justify-center rounded-lg transition-colors disabled:cursor-not-allowed disabled:opacity-40 ${size === 'sm' ? 'h-8 w-8' : 'h-9 w-9'} ${TONES[tone]} ${className}`;
  const icon = <Icon className={size === 'sm' ? 'h-4 w-4' : 'h-[18px] w-[18px]'} aria-hidden="true" />;
  return (
    <Tooltip label={label} side={side}>
      {to ? <Link to={to} className={cls} aria-label={label}>{icon}</Link>
        : <button type={type} onClick={onClick} disabled={disabled} className={cls} aria-label={label}>{icon}</button>}
    </Tooltip>
  );
}
