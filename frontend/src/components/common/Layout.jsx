import { Link } from 'react-router-dom';
import { SearchX } from 'lucide-react';
import { EmptyState } from './States';
import Pagination from './Pagination';

/** Titled card section used on detail pages and the dashboard. */
export function Section({ title, subtitle, action, children, className = '', flush = false }) {
  return (
    <section className={`card ${className}`}>
      {(title || action) && (
        <div className="flex items-center justify-between gap-3 border-b border-line px-4 py-3">
          <div className="min-w-0"><h2 className="truncate text-sm font-semibold">{title}</h2>{subtitle && <p className="text-xs text-muted">{subtitle}</p>}</div>
          {action}
        </div>
      )}
      <div className={flush ? '' : 'p-4'}>{children}</div>
    </section>
  );
}

/** Label/value pairs (<dl>) for details drawers and pages. */
export function DetailGrid({ items, cols = 2 }) {
  return (
    <dl className={`grid gap-x-6 gap-y-4 ${cols === 1 ? '' : 'sm:grid-cols-2'}`}>
      {items.filter(Boolean).map((it) => (
        <div key={it.label} className={`min-w-0 ${it.wide ? 'sm:col-span-2' : ''}`}>
          <dt className="eyebrow">{it.label}</dt>
          <dd className="mt-1 break-words text-sm text-ink">{it.value ?? '—'}</dd>
        </div>
      ))}
    </dl>
  );
}

export const CardGrid = ({ children, className = '' }) => <div className={`grid gap-4 sm:grid-cols-2 xl:grid-cols-3 ${className}`}>{children}</div>;

/**
 * Renders a `useListView` result as a card grid with pagination and a helpful empty state.
 * Keeps hundreds of records usable: only one page of cards is ever in the DOM.
 */
export function CardList({ view, render, empty, grid = true }) {
  if (view.total === 0) {
    return view.hasActive
      ? <EmptyState icon={SearchX} title="No matches" message="Nothing matches your search or filters." action={<button type="button" className="btn btn-secondary" onClick={view.clear}>Clear filters</button>} />
      : <EmptyState {...empty} />;
  }
  return (
    <>
      {grid ? <CardGrid>{view.pageItems.map(render)}</CardGrid> : <div className="space-y-2">{view.pageItems.map(render)}</div>}
      <Pagination page={view.page} pages={view.pages} total={view.total} pageSize={view.pageSize} onPage={view.setPage} />
    </>
  );
}

export function NotFoundCard({ what, backTo, backLabel }) {
  return (
    <EmptyState title={`${what} not found`} message="It may have been deleted, or the link is out of date."
      action={<Link to={backTo} className="btn btn-primary">{backLabel}</Link>} />
  );
}

/** Small key/value row used inside cards and lists. */
export function KV({ label, value, className = '' }) {
  return <div className={`flex items-center justify-between gap-3 text-sm ${className}`}><span className="text-muted">{label}</span><span className="font-medium text-ink">{value}</span></div>;
}
