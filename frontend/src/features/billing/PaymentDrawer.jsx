import FormDrawer from '../../components/common/FormDrawer';
import Combobox from '../../components/common/Combobox';
import { TextField, SelectField } from '../../components/common/Fields';
import { KV } from '../../components/common/Layout';
import { useData } from '../../context/DataContext';
import { useToast } from '../../context/ToastContext';
import { useForm } from '../../hooks/useForm';
import { PAYMENT_METHODS } from '../../utils/constants';
import { toDateTimeInput, money, idLabel, fmtDate } from '../../utils/format';

/** Record a payment against a bill. Shows the live outstanding balance and blocks overpayment. */
export default function PaymentDrawer({ billId = '', onClose }) {
  const { db, L, actions } = useData();
  const toast = useToast();
  const initial = billId ? L.billInfo(Number(billId)) : null;
  const form = useForm({ bill_id: billId || '', amount: initial?.outstanding > 0 ? initial.outstanding : '', payment_method: 'UPI', paid_at: toDateTimeInput(new Date()) });
  const v = form.values;
  const options = db.bills.map((b) => L.billInfo(b)).filter((i) => i.outstanding > 0 && i.status !== 'VOID').sort((a, b) => a.bill.due_at.localeCompare(b.bill.due_at))
    .map((i) => ({ value: i.bill.bill_id, label: `${idLabel('bills', i.bill.bill_id)} — ${L.patientName(i.bill.patient_id)}`, sub: `Outstanding ${money(i.outstanding)} · due ${fmtDate(i.bill.due_at)}` }));
  const info = v.bill_id ? L.billInfo(Number(v.bill_id)) : null;
  const pick = (id) => { form.set('bill_id', id); const i = L.billInfo(Number(id)); if (i) form.set('amount', i.outstanding); };
  const save = async (vals) => {
    const p = await actions.payments.record(vals);
    form.markClean();
    const after = L.billInfo(Number(vals.bill_id));
    toast.success(`${money(p.amount)} recorded via ${p.payment_method}.`);
    onClose(p);
    return after;
  };
  return (
    <FormDrawer onClose={() => onClose()} title="Record payment" subtitle="Payments update the bill balance and status automatically" form={form} onSave={save} submitLabel="Record payment">
      <Combobox label="Bill" required options={options} value={v.bill_id} onChange={pick} error={form.errors.bill_id} placeholder="Search bills with an outstanding balance" emptyText="No bills have an outstanding balance." />
      {info && (
        <div className="space-y-1.5 rounded-lg border border-line bg-elevated p-3.5">
          <KV label="Patient" value={L.patientName(info.bill.patient_id)} /><KV label="Bill total" value={money(info.total)} /><KV label="Already paid" value={money(info.paid)} />
          <KV label="Outstanding" value={<span className="text-base font-semibold">{money(info.outstanding)}</span>} />
        </div>
      )}
      <div>
        <TextField label="Amount (₹)" type="number" required min="0.01" step="0.01" {...form.bind('amount')} />
        {info && <button type="button" className="link mt-1.5 text-xs" onClick={() => form.set('amount', info.outstanding)}>Pay full balance ({money(info.outstanding)})</button>}
      </div>
      <SelectField label="Payment method" required options={PAYMENT_METHODS} {...form.bind('payment_method')} />
      <TextField label="Payment date & time" type="datetime-local" required max={toDateTimeInput(new Date())} {...form.bind('paid_at')} />
    </FormDrawer>
  );
}
