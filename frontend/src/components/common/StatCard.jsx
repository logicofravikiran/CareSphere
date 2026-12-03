import { Link } from 'react-router-dom';

export default function StatCard({ icon: Icon, label, value, hint, tone = 'brand', to, className = '' }) {
  const body = (
    <div className={`card flex items-start gap-3.5 p-4 ${to ? 'card-hover' : ''} ${className}`}>
      <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-lg ring-1 ring-inset tone-${tone}`}>
        <Icon className="h-5 w-5" aria-hidden="true" />
      </span>
      <div className="min-w-0">
        <p className="text-xs font-medium text-muted">{label}</p>
        <p className="mt-0.5 truncate text-2xl font-semibold leading-tight tracking-tight text-ink">{value}</p>
        {hint && <p className="mt-0.5 truncate text-xs text-muted">{hint}</p>}
      </div>
    </div>
  );
  return to ? <Link to={to} className="block rounded-xl">{body}</Link> : body;
}
