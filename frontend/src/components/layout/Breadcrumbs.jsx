import { Link, useLocation } from 'react-router-dom';
import { ChevronRight } from 'lucide-react';
import { useBreadcrumbs } from '../../context/BreadcrumbContext';
import { ROUTE_LABELS } from '../../config/navigation';

export default function Breadcrumbs() {
  const { pathname } = useLocation();
  const { labels } = useBreadcrumbs();
  const segs = pathname.split('/').filter(Boolean);
  if (!segs.length) return <span className="text-sm font-medium text-ink">Dashboard</span>;
  const crumbs = segs.map((s, i) => {
    const path = `/${segs.slice(0, i + 1).join('/')}`;
    return { path, label: ROUTE_LABELS[s] || labels[path] || (/^\d+$/.test(s) ? 'Details' : s) };
  });
  return (
    <nav aria-label="Breadcrumb" className="min-w-0">
      <ol className="flex min-w-0 items-center gap-1 text-sm">
        <li className="hidden shrink-0 sm:block"><Link to="/" className="text-muted hover:text-ink">Home</Link></li>
        {crumbs.map((c, i) => {
          const last = i === crumbs.length - 1;
          return (
            <li key={c.path} className={`flex min-w-0 items-center gap-1 ${!last ? 'hidden sm:flex' : ''}`}>
              <ChevronRight className="hidden h-3.5 w-3.5 shrink-0 text-muted sm:block" aria-hidden="true" />
              {last ? <span aria-current="page" className="truncate font-medium text-ink">{c.label}</span> : <Link to={c.path} className="truncate text-muted hover:text-ink">{c.label}</Link>}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
