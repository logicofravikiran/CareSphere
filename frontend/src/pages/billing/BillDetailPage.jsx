import { useEffect, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { Pencil, Printer, CreditCard, Ban, User } from 'lucide-react';
import PageHeader from '../../components/common/PageHeader';
import { Section, NotFoundCard, KV } from '../../components/common/Layout';
import { StatusBadge, Badge } from '../../components/common/Badges';
import InvoicePreview from '../../features/billing/InvoicePreview';
import PaymentDrawer from '../../features/billing/PaymentDrawer';
import { useData } from '../../context/DataContext';
import { useConfirm } from '../../context/ConfirmContext';
import { useRun } from '../../hooks/useRun';
import { useCrumb } from '../../context/BreadcrumbContext';
import { fmtDateTime, idLabel, money } from '../../utils/format';

export default function BillDetailPage() {
  const { id } = useParams();
  const { L, actions } = useData();
  const confirm = useConfirm();
  const run = useRun();
  const [params, setParams] = useSearchParams();
  const [paying, setPaying] = useState(false);
  const bill = L.bill.get(Number(id));
  useCrumb(bill ? idLabel('bills', bill.bill_id) : null);
  useEffect(() => { if (bill && params.get('print')) { setParams({}, { replace: true }); setTimeout(() => window.print(), 300); } /* eslint-disable-next-line */ }, [bill?.bill_id]);
  if (!bill) return <NotFoundCard what="Bill" backTo="/billing" backLabel="Back to billing" />;
  const i = L.billInfo(bill);
  const canPay = i.outstanding > 0 && i.status !== 'VOID';

  const voidBill = async () => { if (await confirm({ title: `Void ${idLabel('bills', bill.bill_id)}?`, message: 'This cannot be undone.', confirmLabel: 'Void bill', tone: 'danger' })) await run(() => actions.bills.void(bill.bill_id), { success: 'Bill voided.' }); };

  return (
    <>
      <PageHeader title={`Bill ${idLabel('bills', bill.bill_id)}`} subtitle={L.patientName(bill.patient_id)}
        actions={<>
          <Link className="btn btn-secondary" to={`/patients/${bill.patient_id}?tab=billing`}><User className="h-4 w-4" aria-hidden="true" />Patient</Link>
          {i.status !== 'VOID' && <Link className="btn btn-secondary" to={`/billing/${bill.bill_id}/edit`}><Pencil className="h-4 w-4" aria-hidden="true" />Edit</Link>}
          {i.status !== 'VOID' && i.payments.length === 0 && <button className="btn btn-danger-soft" onClick={voidBill}><Ban className="h-4 w-4" aria-hidden="true" />Void</button>}
          <button className="btn btn-secondary" onClick={() => window.print()}><Printer className="h-4 w-4" aria-hidden="true" />Print</button>
          {canPay && <button className="btn btn-primary" onClick={() => setPaying(true)}><CreditCard className="h-4 w-4" aria-hidden="true" />Record payment</button>}
        </>} />
      <div className="grid gap-5 xl:grid-cols-3">
        <div className="no-print space-y-5 xl:order-2">
          <Section title="Balance" action={<span className="flex gap-1.5"><StatusBadge kind="bill" value={i.status} />{i.overdue && <Badge tone="danger">Overdue</Badge>}</span>}>
            <div className="space-y-2"><KV label="Total" value={money(i.total)} /><KV label="Paid" value={money(i.paid)} /><KV label="Outstanding" value={<span className="text-lg font-semibold">{money(i.outstanding)}</span>} /></div>
            {i.mismatch && <p className="mt-3 text-xs text-muted">Stored status ({bill.bill_status}) differed from payments; showing the calculated status.</p>}
          </Section>
          <Section title={`Payment history (${i.payments.length})`} flush>
            {i.payments.length === 0 ? <p className="p-4 text-sm text-muted">No payments recorded yet.</p> : (
              <ul className="divide-y divide-line">{[...i.payments].sort((a, b) => b.paid_at.localeCompare(a.paid_at)).map((p) => <li key={p.payment_id}><Link to={`/payments?open=${p.payment_id}`} className="flex items-center justify-between gap-3 px-4 py-3 hover:bg-elevated"><span><span className="block text-sm font-semibold">{money(p.amount)}</span><span className="block text-xs text-muted">{fmtDateTime(p.paid_at)}</span></span><span className="badge tone-neutral">{p.payment_method}</span></Link></li>)}</ul>
            )}
          </Section>
        </div>
        <div className="xl:col-span-2 xl:order-1"><InvoicePreview bill={bill} /></div>
      </div>
      {paying && <PaymentDrawer billId={bill.bill_id} onClose={() => setPaying(false)} />}
    </>
  );
}
