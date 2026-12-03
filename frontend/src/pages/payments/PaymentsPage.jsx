import { useMemo, useState } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import { Wallet, Plus, Landmark, Smartphone, CreditCard, Banknote, Receipt, Clock } from 'lucide-react';
import PageHeader from '../../components/common/PageHeader';
import RecordCard from '../../components/cards/RecordCard';
import Avatar from '../../components/common/Avatar';
import StatCard from '../../components/common/StatCard';
import { SearchInput, FilterSelect, Toolbar, DateRange } from '../../components/common/Controls';
import { CardList, DetailGrid, Section } from '../../components/common/Layout';
import { Drawer } from '../../components/dialogs/Overlay';
import { ChartCard, Donut } from '../../components/charts/Charts';
import { StatusBadge } from '../../components/common/Badges';
import PaymentDrawer from '../../features/billing/PaymentDrawer';
import { useData } from '../../context/DataContext';
import { useListView } from '../../hooks/useListView';
import { useQueryAction } from '../../hooks/useQueryAction';
import { computePaymentAnalytics } from '../../utils/dashboard';
import { PAYMENT_METHODS } from '../../utils/constants';
import { fmtDateTime, idLabel, money, moneyCompact, plural, todayStr } from '../../utils/format';

const METHOD_ICON = { CASH: Banknote, UPI: Smartphone, CARD: CreditCard, TRANSFER: Landmark };

export default function PaymentsPage() {
  const { db, L } = useData();
  const [params, setParams] = useSearchParams();
  const [recording, setRecording] = useState(null);
  const [openId, setOpenId] = useState(() => Number(params.get('open')) || null);
  useQueryAction('record', (p) => setRecording({ bill: p.get('bill') || '' }));
  const billParam = params.get('bill'); const patientParam = params.get('patient');
  const rows = useMemo(() => db.payments.map((p) => ({ p, c: L.paymentCtx(p) })), [db.payments, L]);
  const an = useMemo(() => computePaymentAnalytics(L), [L]);
  const view = useListView(rows, {
    search: ({ p, c }) => `${idLabel('payments', p.payment_id)} ${idLabel('bills', p.bill_id)} ${c.patient ? L.patientName(c.patient.patient_id) : ''} ${p.payment_method}`,
    filters: { method: ({ p }, v) => p.payment_method === v, from: ({ p }, v) => p.paid_at.slice(0, 10) >= v, to: ({ p }, v) => p.paid_at.slice(0, 10) <= v, bill: ({ p }, v) => String(p.bill_id) === v, patient: ({ c }, v) => String(c.patient?.patient_id) === v },
    sorters: { newest: (a, b) => b.p.paid_at.localeCompare(a.p.paid_at), oldest: (a, b) => a.p.paid_at.localeCompare(b.p.paid_at), amount: (a, b) => b.p.amount - a.p.amount },
    defaultSort: 'newest', initial: { ...(billParam ? { bill: billParam } : {}), ...(patientParam ? { patient: patientParam } : {}) },
  });
  const today = todayStr();
  const todays = db.payments.filter((p) => p.paid_at.slice(0, 10) === today).reduce((s, p) => s + p.amount, 0);
  const opened = openId ? rows.find((r) => r.p.payment_id === openId) : null;
  const closeOpen = () => { setOpenId(null); if (params.get('open')) { const n = new URLSearchParams(params); n.delete('open'); setParams(n, { replace: true }); } };
  const methodData = an.byMethod.filter((m) => m.amount > 0).map((m) => ({ name: m.method, value: m.amount }));

  return (
    <>
      <PageHeader title="Payments" subtitle="Every payment received, with method analytics. Payments are permanent records and can't be edited."
        actions={<button className="btn btn-primary" onClick={() => setRecording({})}><Plus className="h-4 w-4" aria-hidden="true" />Record payment</button>} />
      <div className="mb-6 grid gap-4 lg:grid-cols-3">
        <div className="grid gap-4 sm:grid-cols-2 lg:col-span-2">
          <StatCard icon={Wallet} label="Total collected" value={moneyCompact(an.total)} hint={money(an.total)} tone="success" />
          <StatCard icon={Receipt} label="Payments recorded" value={an.count} hint={an.count ? `Average ${money(an.total / an.count)}` : undefined} tone="info" />
          <StatCard icon={Clock} label="Collected today" value={money(todays)} tone="brand" />
          <div className="card p-4"><p className="mb-2 text-xs font-medium text-muted">By method</p><ul className="space-y-1.5">{an.byMethod.map((m) => { const I = METHOD_ICON[m.method]; return <li key={m.method} className="flex items-center justify-between text-sm"><span className="flex items-center gap-2 text-muted"><I className="h-3.5 w-3.5" aria-hidden="true" />{m.method} <span className="text-xs">({m.count})</span></span><span className="font-medium">{money(m.amount)}</span></li>; })}</ul></div>
        </div>
        <ChartCard title="Payment method analytics" subtitle="Share of amount collected" empty={methodData.length === 0} height={210} summary="Donut chart of amount collected by payment method"><Donut data={methodData} center={moneyCompact(an.total)} centerLabel="collected" fmt={money} /></ChartCard>
      </div>
      <Toolbar hasActive={view.hasActive} onClear={() => { view.clear(); setParams({}, { replace: true }); }} summary={`${plural(view.total, 'payment')} · ${money(view.filtered.reduce((s, r) => s + r.p.amount, 0))}`}>
        <SearchInput className="lg:w-64" value={view.q} onChange={view.setQuery} placeholder="Search payment ID, bill, patient…" label="Search payments" />
        <FilterSelect label="Method" value={view.filters.method} onChange={(v) => view.setFilter('method', v)} options={PAYMENT_METHODS} allLabel="All methods" />
        {patientParam && <span className="badge tone-brand">Patient: {L.patientName(Number(patientParam))}</span>}
        {billParam && <span className="badge tone-brand">Bill: {idLabel('bills', Number(billParam))}</span>}
        <DateRange label="Paid" from={view.filters.from} to={view.filters.to} onFrom={(v) => view.setFilter('from', v)} onTo={(v) => view.setFilter('to', v)} />
        <label className="flex items-center gap-2 text-sm text-muted lg:ml-auto"><span>Sort by</span><select aria-label="Sort payments" className="input w-auto" value={view.sort} onChange={(e) => view.setSort(e.target.value)}><option value="newest">Newest</option><option value="oldest">Oldest</option><option value="amount">Amount</option></select></label>
      </Toolbar>
      <CardList view={view} empty={{ icon: Wallet, title: 'No payments yet', message: 'Record a payment against a bill.' }}
        render={({ p, c }) => {
          const I = METHOD_ICON[p.payment_method] || Wallet;
          return (
            <RecordCard key={p.payment_id} onClick={() => setOpenId(p.payment_id)} avatar={<Avatar name={c.patient ? L.patientName(c.patient.patient_id) : '?'} seed={c.patient?.patient_id} />} eyebrow={idLabel('payments', p.payment_id)} title={money(p.amount)} subtitle={c.patient ? L.patientName(c.patient.patient_id) : 'Unknown'}
              badges={<span className="badge tone-neutral"><I className="h-3 w-3" aria-hidden="true" />{p.payment_method}</span>}
              meta={[{ icon: Receipt, value: idLabel('bills', p.bill_id) }, { icon: Clock, value: fmtDateTime(p.paid_at) }]} />
          );
        }} />
      {recording && <PaymentDrawer billId={recording.bill || ''} onClose={() => setRecording(null)} />}
      {opened && (
        <Drawer open onClose={closeOpen} title={`Payment ${idLabel('payments', opened.p.payment_id)}`} subtitle={fmtDateTime(opened.p.paid_at)}>
          <DetailGrid items={[
            { label: 'Amount', value: <span className="text-lg font-semibold">{money(opened.p.amount)}</span> }, { label: 'Method', value: opened.p.payment_method },
            { label: 'Patient', value: opened.c.patient ? <Link className="link" to={`/patients/${opened.c.patient.patient_id}?tab=payments`}>{L.patientName(opened.c.patient.patient_id)}</Link> : '—' },
            { label: 'Bill', value: <Link className="link" to={`/billing/${opened.p.bill_id}`}>{idLabel('bills', opened.p.bill_id)}</Link> },
            { label: 'Bill status', value: opened.c.bill ? <StatusBadge kind="bill" value={L.billInfo(opened.c.bill).status} /> : '—' }, { label: 'Bill outstanding', value: opened.c.bill ? money(L.billInfo(opened.c.bill).outstanding) : '—' },
          ]} />
          <Link className="btn btn-secondary mt-6" to={`/payments?bill=${opened.p.bill_id}`} onClick={closeOpen}>All payments for this bill</Link>
        </Drawer>
      )}
    </>
  );
}
