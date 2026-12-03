import { useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Receipt, FilePlus2, Wallet, AlertTriangle, TrendingUp, Eye, Pencil, Ban, CreditCard, Printer, CalendarDays } from 'lucide-react';
import PageHeader from '../../components/common/PageHeader';
import RecordCard from '../../components/cards/RecordCard';
import Avatar from '../../components/common/Avatar';
import StatCard from '../../components/common/StatCard';
import { StatusBadge, Badge } from '../../components/common/Badges';
import { SearchInput, FilterSelect, Toolbar, DateRange } from '../../components/common/Controls';
import { CardList } from '../../components/common/Layout';
import { ChartCard, Donut } from '../../components/charts/Charts';
import PaymentDrawer from '../../features/billing/PaymentDrawer';
import { useData } from '../../context/DataContext';
import { useConfirm } from '../../context/ConfirmContext';
import { useRun } from '../../hooks/useRun';
import { useListView } from '../../hooks/useListView';
import { computeBillingAnalytics } from '../../utils/dashboard';
import { BILL_LABEL } from '../../utils/constants';
import { fmtDate, fullName, idLabel, money, moneyCompact, plural } from '../../utils/format';

export default function BillingPage() {
  const { db, L, actions } = useData();
  const confirm = useConfirm();
  const run = useRun();
  const [params] = useSearchParams();
  const [paying, setPaying] = useState(null);
  const an = useMemo(() => computeBillingAnalytics(L), [L]);
  const rows = useMemo(() => db.bills.map((b) => L.billInfo(b)), [db.bills, L]);
  const patientsWithBills = [...new Set(db.bills.map((b) => b.patient_id))].map((id) => ({ value: id, label: L.patientName(id) })).sort((a, b) => a.label.localeCompare(b.label));
  const view = useListView(rows, {
    search: (i) => `${idLabel('bills', i.bill.bill_id)} ${i.bill.bill_id} ${L.patientName(i.bill.patient_id)} ${i.status}`,
    filters: { status: (i, v) => i.status === v, overdue: (i) => i.overdue, patient: (i, v) => String(i.bill.patient_id) === v, from: (i, v) => i.bill.issued_at.slice(0, 10) >= v, to: (i, v) => i.bill.issued_at.slice(0, 10) <= v },
    sorters: { newest: (a, b) => b.bill.issued_at.localeCompare(a.bill.issued_at), due: (a, b) => a.bill.due_at.localeCompare(b.bill.due_at), amount: (a, b) => b.total - a.total, balance: (a, b) => b.outstanding - a.outstanding },
    defaultSort: 'newest', initial: { ...(params.get('status') ? { status: params.get('status') } : {}), ...(params.get('overdue') ? { overdue: true } : {}), ...(params.get('patient') ? { patient: params.get('patient') } : {}) },
  });

  const voidBill = async (i) => {
    if (await confirm({ title: `Void ${idLabel('bills', i.bill.bill_id)}?`, message: 'A void bill no longer counts as revenue or receivable. Bills that already have payments cannot be voided.', confirmLabel: 'Void bill', tone: 'danger' })) await run(() => actions.bills.void(i.bill.bill_id), { success: 'Bill voided.' });
  };

  return (
    <>
      <PageHeader title="Billing" subtitle="Invoices, balances and collections. Balances are always calculated from recorded payments."
        actions={<Link to="/billing/new" className="btn btn-primary"><FilePlus2 className="h-4 w-4" aria-hidden="true" />Create bill</Link>} />
      <div className="mb-6 grid gap-4 lg:grid-cols-3">
        <div className="grid gap-4 sm:grid-cols-2 lg:col-span-2">
          <StatCard icon={Receipt} label="Total billed" value={moneyCompact(an.billed)} hint={money(an.billed)} tone="info" />
          <StatCard icon={Wallet} label="Collected" value={moneyCompact(an.collected)} hint={an.billed ? `${Math.round((an.collected / an.billed) * 100)}% of billed` : undefined} tone="success" />
          <StatCard icon={TrendingUp} label="Outstanding" value={moneyCompact(an.outstanding)} hint={money(an.outstanding)} tone="warning" />
          <StatCard icon={AlertTriangle} label="Overdue" value={moneyCompact(an.overdueAmount)} hint={`${plural(an.overdueCount, 'bill')} past due`} tone="danger" to="/billing?overdue=1" />
        </div>
        <ChartCard title="Bills by status" empty={an.byStatus.length === 0} height={190} summary="Donut chart of bills by status"><Donut data={an.byStatus} center={rows.length} centerLabel="bills" /></ChartCard>
      </div>
      <Toolbar hasActive={view.hasActive} onClear={view.clear} summary={plural(view.total, 'bill')}>
        <SearchInput className="lg:w-64" value={view.q} onChange={view.setQuery} placeholder="Search bill ID or patient…" label="Search bills" />
        <FilterSelect label="Status" value={view.filters.status} onChange={(v) => view.setFilter('status', v)} options={Object.entries(BILL_LABEL).map(([value, label]) => ({ value, label }))} allLabel="All statuses" />
        <FilterSelect label="Patient" value={view.filters.patient} onChange={(v) => view.setFilter('patient', v)} options={patientsWithBills} allLabel="All patients" />
        <label className="flex items-center gap-2 rounded-lg border border-line bg-surface px-3 py-2 text-sm"><input type="checkbox" checked={!!view.filters.overdue} onChange={(e) => view.setFilter('overdue', e.target.checked)} className="accent-[rgb(var(--c-brand))]" />Overdue only</label>
        <DateRange label="Issued" from={view.filters.from} to={view.filters.to} onFrom={(v) => view.setFilter('from', v)} onTo={(v) => view.setFilter('to', v)} />
        <label className="flex items-center gap-2 text-sm text-muted lg:ml-auto"><span>Sort by</span><select aria-label="Sort bills" className="input w-auto" value={view.sort} onChange={(e) => view.setSort(e.target.value)}><option value="newest">Newest</option><option value="due">Due date</option><option value="amount">Amount</option><option value="balance">Outstanding</option></select></label>
      </Toolbar>
      <CardList view={view} empty={{ icon: Receipt, title: 'No bills', message: 'Create the first bill.', action: <Link to="/billing/new" className="btn btn-primary">Create bill</Link> }}
        render={(i) => {
          const b = i.bill; const pct = i.total ? Math.min(100, (i.paid / i.total) * 100) : 0;
          return (
            <RecordCard key={b.bill_id} to={`/billing/${b.bill_id}`} avatar={<Avatar name={L.patientName(b.patient_id)} seed={b.patient_id} />} eyebrow={idLabel('bills', b.bill_id)} title={L.patientName(b.patient_id)} subtitle={b.admission_id ? `Admission ${idLabel('admissions', b.admission_id)}` : 'Outpatient'}
              badges={<><StatusBadge kind="bill" value={i.status} />{i.overdue && <Badge tone="danger">Overdue</Badge>}</>}
              meta={[{ icon: CalendarDays, label: 'Issued', value: fmtDate(b.issued_at) }, { icon: CalendarDays, label: 'Due', value: fmtDate(b.due_at) }]}
              footer={<span className="text-xs text-muted">Balance <span className="text-sm font-semibold text-ink">{money(i.outstanding)}</span></span>}
              actions={[{ label: 'View bill', icon: Eye, to: `/billing/${b.bill_id}` }, i.outstanding > 0 && i.status !== 'VOID' && { label: 'Record payment', icon: CreditCard, tone: 'success', onClick: () => setPaying(b.bill_id) },
                i.status !== 'VOID' && { label: 'Edit bill', icon: Pencil, to: `/billing/${b.bill_id}/edit` }, i.status !== 'VOID' && i.payments.length === 0 && { label: 'Void bill', icon: Ban, tone: 'danger', onClick: () => voidBill(i) }, { label: 'Print invoice', icon: Printer, to: `/billing/${b.bill_id}?print=1` }]}>
              <div><div className="mb-1 flex justify-between text-xs text-muted"><span>{money(i.paid)} paid</span><span>{money(i.total)}</span></div>
                <div className="h-1.5 overflow-hidden rounded-full bg-elevated" role="progressbar" aria-label="Amount paid" aria-valuenow={Math.round(pct)} aria-valuemin={0} aria-valuemax={100}><div className="h-full rounded-full bg-emerald-500" style={{ width: `${pct}%` }} /></div></div>
            </RecordCard>
          );
        }} />
      {paying && <PaymentDrawer billId={paying} onClose={() => setPaying(null)} />}
    </>
  );
}
