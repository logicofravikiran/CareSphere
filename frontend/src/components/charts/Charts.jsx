import { Bar, BarChart, CartesianGrid, Cell, Legend, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { BarChart3 } from 'lucide-react';
import { useTheme } from '../../context/ThemeContext';
import { EmptyState } from '../common/States';

/**
 * Chart colours: categorical slots from the validated reference palette, stepped separately for light and
 * dark surfaces (not an automatic flip). A colour belongs to the ENTITY (e.g. "Completed"), never to its rank.
 */
const PALETTE = {
  light: { blue: '#2a78d6', orange: '#eb6834', aqua: '#1baf7a', yellow: '#eda100', slate: '#94a3b8', surface: '#ffffff', grid: '#e2e8f0', axis: '#64748b', text: '#1e293b' },
  dark: { blue: '#3987e5', orange: '#d95926', aqua: '#199e70', yellow: '#c98500', slate: '#64748b', surface: '#111b2e', grid: '#25334d', axis: '#94a3b8', text: '#e5eaf2' },
};
export const SERIES = {
  Completed: 'aqua', Scheduled: 'blue', 'Cancelled / no-show': 'orange', Cancelled: 'slate', 'No show': 'orange',
  Billed: 'blue', Collected: 'aqua', Occupied: 'blue', Available: 'aqua', Maintenance: 'yellow',
  CASH: 'aqua', UPI: 'blue', CARD: 'yellow', TRANSFER: 'orange',
  OPEN: 'blue', 'PART PAID': 'yellow', PAID: 'aqua', VOID: 'slate',
};

export function useChartTheme() {
  const { isDark } = useTheme();
  const p = PALETTE[isDark ? 'dark' : 'light'];
  return { ...p, color: (name) => p[SERIES[name] || 'blue'] };
}

export function ChartCard({ title, subtitle, empty, emptyText = 'No data to chart yet.', children, className = '', height = 260, summary }) {
  return (
    <section className={`card flex flex-col ${className}`} aria-label={title}>
      <div className="border-b border-line px-4 py-3"><h2 className="text-sm font-semibold">{title}</h2>{subtitle && <p className="text-xs text-muted">{subtitle}</p>}</div>
      <div className="flex-1 p-4">
        {empty ? <EmptyState icon={BarChart3} title="Nothing to show" message={emptyText} className="py-8" />
          : <div style={{ height }} role="img" aria-label={summary || title}>{children}</div>}
      </div>
    </section>
  );
}

function Tip({ active, payload, label, fmt, t }) {
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded-lg border border-line bg-surface px-3 py-2 text-xs shadow-pop">
      {label != null && <p className="mb-1 font-semibold text-ink">{label}</p>}
      {payload.map((p) => (
        <p key={p.dataKey || p.name} className="flex items-center gap-2 text-muted">
          <span aria-hidden="true" className="inline-block h-2.5 w-2.5 rounded-sm" style={{ background: p.color || p.payload?.fill || t.blue }} />
          <span>{p.name}</span><span className="ml-auto pl-3 font-semibold text-ink">{fmt ? fmt(p.value) : p.value}</span>
        </p>
      ))}
    </div>
  );
}

const legendFmt = (t) => (value) => <span style={{ color: t.axis, fontSize: 12 }}>{value}</span>;

/** Vertical bars. `stacked` keeps a 2px surface gap between segments. */
export function Bars({ data, xKey, series, stacked = false, fmt, yFmt, interval = 'preserveEnd', layout = 'horizontal' }) {
  const t = useChartTheme();
  const horizontal = layout === 'horizontal';
  return (
    <ResponsiveContainer width="100%" height="100%">
      <BarChart data={data} layout={layout} margin={{ top: 4, right: 8, left: horizontal ? -8 : 8, bottom: 0 }} barCategoryGap="22%">
        <CartesianGrid stroke={t.grid} strokeDasharray="3 3" vertical={!horizontal} horizontal={horizontal} />
        {horizontal ? <XAxis dataKey={xKey} tick={{ fill: t.axis, fontSize: 11 }} tickLine={false} axisLine={{ stroke: t.grid }} interval={interval} />
          : <XAxis type="number" allowDecimals={false} tick={{ fill: t.axis, fontSize: 11 }} tickLine={false} axisLine={false} />}
        {horizontal ? <YAxis allowDecimals={false} tick={{ fill: t.axis, fontSize: 11 }} tickLine={false} axisLine={false} tickFormatter={yFmt} width={yFmt ? 52 : 32} />
          : <YAxis type="category" dataKey={xKey} tick={{ fill: t.axis, fontSize: 11 }} tickLine={false} axisLine={false} width={96} />}
        <Tooltip cursor={{ fill: t.grid, opacity: 0.35 }} content={<Tip fmt={fmt} t={t} />} />
        <Legend iconType="circle" iconSize={8} formatter={legendFmt(t)} wrapperStyle={{ paddingTop: 8 }} />
        {series.map((s) => (
          <Bar key={s} dataKey={s} name={s} fill={t.color(s)} stackId={stacked ? 'a' : undefined} stroke={stacked ? t.surface : 'none'} strokeWidth={stacked ? 2 : 0}
            radius={stacked ? 0 : horizontal ? [4, 4, 0, 0] : [0, 4, 4, 0]} maxBarSize={32} />
        ))}
      </BarChart>
    </ResponsiveContainer>
  );
}

/** Donut with the total in the middle. data: [{ name, value }]. */
export function Donut({ data, center, centerLabel, fmt }) {
  const t = useChartTheme();
  return (
    <div className="relative h-full">
      <ResponsiveContainer width="100%" height="100%">
        <PieChart>
          <Pie data={data} dataKey="value" nameKey="name" innerRadius="58%" outerRadius="82%" paddingAngle={2} stroke={t.surface} strokeWidth={2} isAnimationActive={false}>
            {data.map((d) => <Cell key={d.name} fill={t.color(d.name)} />)}
          </Pie>
          <Tooltip content={<Tip fmt={fmt} t={t} />} />
          <Legend iconType="circle" iconSize={8} formatter={legendFmt(t)} verticalAlign="bottom" />
        </PieChart>
      </ResponsiveContainer>
      <div className="pointer-events-none absolute inset-x-0 top-[38%] -translate-y-1/2 text-center">
        <p className="text-2xl font-semibold leading-none text-ink">{center}</p>
        {centerLabel && <p className="mt-1 text-xs text-muted">{centerLabel}</p>}
      </div>
    </div>
  );
}
