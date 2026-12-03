// Logo: a medical cross inside a sphere (circle with a soft orbit ring). Pure SVG, theme aware.
export function LogoMark({ size = 32, className = '' }) {
  return (
    <svg viewBox="0 0 32 32" width={size} height={size} className={className} aria-hidden="true" focusable="false">
      <circle cx="16" cy="16" r="15" className="fill-brand" />
      <circle cx="16" cy="16" r="12" fill="none" className="stroke-brand-fg" strokeOpacity=".45" strokeWidth="1" />
      <path d="M13.5 8h5v5.5H24v5h-5.5V24h-5v-5.5H8v-5h5.5z" className="fill-brand-fg" />
    </svg>
  );
}

export default function Logo({ collapsed = false, className = '' }) {
  return (
    <div className={`flex items-center gap-2.5 ${className}`}>
      <LogoMark size={34} className="shrink-0" />
      {!collapsed && (
        <div className="min-w-0 leading-tight">
          <p className="truncate text-[17px] font-bold tracking-tight text-ink">CareSphere</p>
          <p className="truncate text-[11px] text-muted">Hospital Management</p>
        </div>
      )}
    </div>
  );
}
