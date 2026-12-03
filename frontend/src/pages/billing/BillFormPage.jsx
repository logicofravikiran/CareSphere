import { useEffect } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { Save } from 'lucide-react';
import PageHeader from '../../components/common/PageHeader';
import { Section, NotFoundCard } from '../../components/common/Layout';
import { TextField, SelectField, MoneyField, FormError } from '../../components/common/Fields';
import Combobox from '../../components/common/Combobox';
import { useData } from '../../context/DataContext';
import { useToast } from '../../context/ToastContext';
import { useForm } from '../../hooks/useForm';
import { useUnsavedGuard } from '../../hooks/useUnsavedGuard';
import { useCrumb } from '../../context/BreadcrumbContext';
import { addDays, fmtDate, fullName, idLabel, money, toDateStr, toDateInput } from '../../utils/format';

export default function BillFormPage() {
  const { id } = useParams();
  const editing = id != null;
  const [params] = useSearchParams();
  const { db, L, actions } = useData();
  const toast = useToast();
  const navigate = useNavigate();
  const bill = editing ? L.bill.get(Number(id)) : null;
  const info = bill ? L.billInfo(bill) : null;
  const today = toDateStr(new Date());
  const form = useForm({ patient_id: params.get('patient') || '', admission_id: params.get('admission') || '', issued_at: today, due_at: toDateStr(addDays(new Date(), 15)), total_amount: '' });
  useCrumb(editing ? 'Edit' : 'New bill');
  useUnsavedGuard(() => form.isDirty());
  useEffect(() => { if (bill) form.reset({ patient_id: bill.patient_id, admission_id: bill.admission_id ?? '', issued_at: toDateInput(bill.issued_at), due_at: bill.due_at, total_amount: bill.total_amount }); /* eslint-disable-next-line */ }, [bill?.bill_id]);
  if (editing && !bill) return <NotFoundCard what="Bill" backTo="/billing" backLabel="Back to billing" />;
  if (editing && info.status === 'VOID') return <NotFoundCard what="Editable bill (this one is void)" backTo={`/billing/${id}`} backLabel="Back to bill" />;

  const v = form.values;
  const locked = !!info && info.payments.length > 0;
  const patients = db.patients.map((p) => ({ value: p.patient_id, label: fullName(p), sub: idLabel('patients', p.patient_id) }));
  const admissions = v.patient_id ? L.admissionsOf(Number(v.patient_id)) : [];
  const adm = v.admission_id ? L.admission.get(Number(v.admission_id)) : null;
  const suggested = adm ? L.admissionCtx(adm).charges : null;

  const save = form.submit(async (vals) => {
    const saved = await actions.bills.save(vals, editing ? Number(id) : null);
    form.markClean();
    toast.success(editing ? 'Bill updated.' : `Bill ${idLabel('bills', saved.bill_id)} created.`);
    navigate(`/billing/${saved.bill_id}`);
  });

  return (
    <>
      <PageHeader title={editing ? `Edit ${idLabel('bills', bill.bill_id)}` : 'Create bill'} subtitle={locked ? 'This bill has payments: only the due date can change.' : 'Bills can be linked to an admission, or left as outpatient charges.'} />
      <form onSubmit={save} noValidate className="max-w-3xl space-y-5">
        <FormError message={form.formError} />
        <Section title="Patient & admission">
          <div className="space-y-4">
            <Combobox label="Patient" required options={patients} value={v.patient_id} onChange={(x) => { form.set('patient_id', x); form.set('admission_id', ''); }} disabled={locked} error={form.errors.patient_id} placeholder="Search patient" />
            <SelectField label="Admission" placeholder="No admission (outpatient)" disabled={locked || !v.patient_id}
              options={admissions.map((a) => ({ value: a.admission_id, label: `${idLabel('admissions', a.admission_id)} · ${L.roomLabel(a.room_id)} · ${fmtDate(a.admitted_at)} (${a.admission_status.toLowerCase()})` }))} hint="Optional. Only this patient's admissions are listed." {...form.bind('admission_id')} />
          </div>
        </Section>
        <Section title="Amount & dates">
          <div className="grid gap-4 sm:grid-cols-2">
            <TextField label="Issue date" type="date" required max={today} disabled={locked} {...form.bind('issued_at')} />
            <TextField label="Due date" type="date" required min={v.issued_at || undefined} {...form.bind('due_at')} />
            <div className="sm:col-span-2">
              <MoneyField label="Total amount" required disabled={locked} hint={locked ? `Already paid ${money(info.paid)} — total is locked.` : undefined} {...form.bind('total_amount')} />
              {suggested != null && !locked && <button type="button" className="link mt-1.5 text-xs" onClick={() => form.set('total_amount', suggested)}>Use estimated room charges ({money(suggested)})</button>}
            </div>
          </div>
        </Section>
        <div className="flex flex-wrap justify-end gap-2">
          <Link to={editing ? `/billing/${id}` : '/billing'} className="btn btn-secondary">Cancel</Link>
          <button type="submit" className="btn btn-primary" disabled={form.saving}><Save className="h-4 w-4" aria-hidden="true" />{form.saving ? 'Saving…' : editing ? 'Save changes' : 'Create bill'}</button>
        </div>
      </form>
    </>
  );
}
