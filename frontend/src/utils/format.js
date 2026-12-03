import { ENTITY } from './constants';

const pad = (n) => String(n).padStart(2, '0');

/* ----------------------------- dates ----------------------------- */
export const toDateStr = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
/** Local ISO timestamp WITHOUT timezone (matches Oracle TIMESTAMP semantics). */
export const toLocalISO = (d = new Date()) => `${toDateStr(d)}T${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;
export const toDateTimeInput = (v) => { const d = parseDate(v); return d ? `${toDateStr(d)}T${pad(d.getHours())}:${pad(d.getMinutes())}` : ''; };
export const toDateInput = (v) => { const d = parseDate(v); return d ? toDateStr(d) : ''; };
export const timeOf = (v) => { const d = parseDate(v); return d ? `${pad(d.getHours())}:${pad(d.getMinutes())}` : ''; };

export function parseDate(v) {
  if (!v) return null;
  if (v instanceof Date) return isNaN(v) ? null : v;
  if (/^\d{4}-\d{2}-\d{2}$/.test(v)) { const [y, m, d] = v.split('-').map(Number); return new Date(y, m - 1, d); }
  const d = new Date(v);
  return isNaN(d) ? null : d;
}
/** Strict check that a YYYY-MM-DD string is a real calendar date. */
export function isRealDate(s) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(s || '')) return false;
  const d = parseDate(s);
  return !!d && toDateStr(d) === s;
}
export const startOfDay = (d = new Date()) => { const x = new Date(parseDate(d)); x.setHours(0, 0, 0, 0); return x; };
export const addDays = (d, n) => { const x = new Date(parseDate(d)); x.setDate(x.getDate() + n); return x; };
export const addMinutes = (d, n) => new Date(parseDate(d).getTime() + n * 60000);
export const isSameDay = (a, b) => toDateStr(parseDate(a)) === toDateStr(parseDate(b));
export const diffDays = (a, b) => Math.round((startOfDay(a) - startOfDay(b)) / 86400000);
export const todayStr = () => toDateStr(new Date());

export const fmtDate = (v) => { const d = parseDate(v); return d ? d.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }) : '—'; };
export const fmtShortDate = (v) => { const d = parseDate(v); return d ? d.toLocaleDateString('en-GB', { day: '2-digit', month: 'short' }) : '—'; };
export const fmtTime = (v) => { const d = parseDate(v); return d ? d.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' }) : '—'; };
export const fmtDateTime = (v) => { const d = parseDate(v); return d ? `${fmtDate(d)}, ${fmtTime(d)}` : '—'; };
export const fmtWeekday = (v) => { const d = parseDate(v); return d ? d.toLocaleDateString('en-GB', { weekday: 'short' }) : ''; };

export function fmtRelative(v, now = new Date()) {
  const d = parseDate(v); if (!d) return '';
  const days = diffDays(d, now);
  if (days === 0) return 'Today';
  if (days === 1) return 'Tomorrow';
  if (days === -1) return 'Yesterday';
  return days > 0 ? `In ${days} days` : `${-days} days ago`;
}

export function calcAge(dob, now = new Date()) {
  const b = parseDate(dob); if (!b) return null;
  let age = now.getFullYear() - b.getFullYear();
  const m = now.getMonth() - b.getMonth();
  if (m < 0 || (m === 0 && now.getDate() < b.getDate())) age -= 1;
  return Math.max(0, age);
}

/* ----------------------------- money ----------------------------- */
export const round2 = (n) => Math.round((Number(n) + Number.EPSILON) * 100) / 100;
const inr = new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', minimumFractionDigits: 2, maximumFractionDigits: 2 });
const inrCompact = new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', notation: 'compact', maximumFractionDigits: 1 });
export const money = (n) => inr.format(Number(n) || 0);
export const moneyCompact = (n) => inrCompact.format(Number(n) || 0);
export const number = (n) => new Intl.NumberFormat('en-IN').format(Number(n) || 0);

/* ----------------------------- names / ids ----------------------------- */
export const fullName = (p) => (p ? `${p.first_name} ${p.last_name}`.trim() : 'Unknown');
export const doctorName = (d) => (d ? `Dr. ${d.first_name} ${d.last_name}`.trim() : 'Unknown doctor');
export const initials = (name = '') => name.replace(/^Dr\.?\s+/i, '').split(/\s+/).filter(Boolean).slice(0, 2).map((s) => s[0].toUpperCase()).join('') || '?';
export const idLabel = (collection, id) => (id == null ? '—' : `${ENTITY[collection].prefix}-${String(id).padStart(4, '0')}`);
export const plural = (n, one, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;
export const titleCase = (s = '') => s.toLowerCase().replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());
