import { ChevronLeft, ChevronRight } from 'lucide-react';

function windowed(page, pages) {
  if (pages <= 7) return Array.from({ length: pages }, (_, i) => i + 1);
  const s = new Set([1, 2, pages - 1, pages, page - 1, page, page + 1]);
  const list = [...s].filter((n) => n >= 1 && n <= pages).sort((a, b) => a - b);
  const out = [];
  list.forEach((n, i) => { if (i && n - list[i - 1] > 1) out.push('…'); out.push(n); });
  return out;
}

export default function Pagination({ page, pages, total, pageSize, onPage }) {
  if (total === 0) return null;
  const from = (page - 1) * pageSize + 1;
  const to = Math.min(total, page * pageSize);
  return (
    <nav aria-label="Pagination" className="mt-6 flex flex-col items-center justify-between gap-3 sm:flex-row">
      <p className="text-sm text-muted">Showing <span className="font-medium text-ink">{from}–{to}</span> of <span className="font-medium text-ink">{total}</span></p>
      {pages > 1 && (
        <ul className="flex items-center gap-1">
          <li><button type="button" className="btn-icon h-8 w-8 border border-line" disabled={page <= 1} onClick={() => onPage(page - 1)} aria-label="Previous page"><ChevronLeft className="h-4 w-4" aria-hidden="true" /></button></li>
          {windowed(page, pages).map((n, i) => (
            <li key={`${n}-${i}`}>
              {n === '…' ? <span className="px-1.5 text-muted" aria-hidden="true">…</span> : (
                <button type="button" onClick={() => onPage(n)} aria-current={n === page ? 'page' : undefined} aria-label={`Page ${n}`}
                  className={`h-8 min-w-8 rounded-lg px-2 text-sm font-medium ${n === page ? 'bg-brand text-brand-fg' : 'text-muted hover:bg-elevated hover:text-ink'}`}>{n}</button>
              )}
            </li>
          ))}
          <li><button type="button" className="btn-icon h-8 w-8 border border-line" disabled={page >= pages} onClick={() => onPage(page + 1)} aria-label="Next page"><ChevronRight className="h-4 w-4" aria-hidden="true" /></button></li>
        </ul>
      )}
    </nav>
  );
}
