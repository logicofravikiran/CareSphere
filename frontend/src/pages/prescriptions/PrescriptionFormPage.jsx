import { useEffect } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { Save, Plus, Trash2 } from 'lucide-react';
import PageHeader from '../../components/common/PageHeader';
import { Section, DetailGrid, NotFoundCard } from '../../components/common/Layout';
import { TextField, TextAreaField, FormError } from '../../components/common/Fields';
import Combobox from '../../components/common/Combobox';
import { IconButton } from '../../components/common/Tooltip';
import { useData } from '../../context/DataContext';
import { useToast } from '../../context/ToastContext';
import { useForm } from '../../hooks/useForm';
import { useUnsavedGuard } from '../../hooks/useUnsavedGuard';
import { useCrumb } from '../../context/BreadcrumbContext';
import { addDays, toDateStr, fmtDate, idLabel, toDateInput } from '../../utils/format';

const blankItem = () => ({ medicine_name: '', dosage: '', frequency: '', duration_days: '', quantity: '' });

export default function PrescriptionFormPage() {
  const { id } = useParams();
  const editing = id != null;
  const [params] = useSearchParams();
  const { L, db, actions } = useData();
  const toast = useToast();
  const navigate = useNavigate();
  const rx = editing ? L.prescription.get(Number(id)) : null;
  const today = toDateStr(new Date());
  const form = useForm({ record_id: params.get('record') || '', prescribed_at: today, valid_until: toDateStr(addDays(new Date(), 30)), instructions: '', items: [blankItem()] });
  useCrumb(editing ? 'Edit' : 'New prescription');
  useUnsavedGuard(() => form.isDirty());
  useEffect(() => {
    if (rx) form.reset({ record_id: rx.record_id, prescribed_at: toDateInput(rx.prescribed_at), valid_until: rx.valid_until, instructions: rx.instructions || '', items: (L.itemsByRx.get(rx.prescription_id) || []).map(({ medicine_name, dosage, frequency, duration_days, quantity }) => ({ medicine_name, dosage, frequency, duration_days, quantity })) });
    // eslint-disable-next-line
  }, [rx?.prescription_id]);
  if (editing && !rx) return <NotFoundCard what="Prescription" backTo="/prescriptions" backLabel="Back to prescriptions" />;

  const v = form.values;
  const options = db.medicalRecords.map((r) => ({ r, c: L.recordCtx(r) })).sort((a, b) => b.r.recorded_at.localeCompare(a.r.recorded_at))
    .map(({ r, c }) => ({ value: r.record_id, label: `${idLabel('medicalRecords', r.record_id)} — ${c.patient ? L.patientName(c.patient.patient_id) : '?'}`, sub: `${r.diagnosis} · ${fmtDate(r.recorded_at)}` }));
  const record = v.record_id ? L.record.get(Number(v.record_id)) : null;
  const rc = record ? L.recordCtx(record) : null;
  const itemErr = form.errors.itemErrors || {};
  const setItem = (i, k, val) => form.setValues((s) => ({ ...s, items: s.items.map((it, j) => (j === i ? { ...it, [k]: val } : it)) }));

  const save = form.submit(async (vals) => {
    const saved = await actions.prescriptions.save({ ...vals, record_id: Number(vals.record_id) }, editing ? Number(id) : null);
    form.markClean();
    toast.success(editing ? 'Prescription updated.' : 'Prescription created.');
    navigate(`/prescriptions/${saved.prescription_id}`);
  });

  return (
    <>
      <PageHeader title={editing ? `Edit ${idLabel('prescriptions', rx.prescription_id)}` : 'New prescription'} subtitle="Prescriptions belong to a medical record; the patient and doctor come from it." />
      <form onSubmit={save} noValidate className="max-w-4xl space-y-5">
        <FormError message={form.formError} />
        <Section title="Medical record">
          <Combobox label="Medical record" required options={options} value={v.record_id} onChange={(x) => form.set('record_id', x)} disabled={editing} error={form.errors.record_id} placeholder="Search by record, patient or diagnosis" />
          {rc && <div className="mt-4 rounded-lg bg-elevated p-4"><DetailGrid items={[{ label: 'Patient', value: rc.patient ? L.patientName(rc.patient.patient_id) : '—' }, { label: 'Doctor', value: rc.doctor ? L.doctorName(rc.doctor.doctor_id) : '—' }, { label: 'Diagnosis', value: record.diagnosis, wide: true }]} /></div>}
        </Section>
        <Section title="Validity & instructions">
          <div className="grid gap-4 sm:grid-cols-2">
            <TextField label="Prescribed date" type="date" required max={today} {...form.bind('prescribed_at')} />
            <TextField label="Valid until" type="date" required min={v.prescribed_at || undefined} {...form.bind('valid_until')} />
            <TextAreaField className="sm:col-span-2" label="Instructions" rows={3} placeholder="General instructions for the patient (optional)" {...form.bind('instructions')} />
          </div>
        </Section>
        <Section title={`Medicines (${v.items.length})`} action={<button type="button" className="btn btn-secondary btn-sm" onClick={() => form.setValues((s) => ({ ...s, items: [...s.items, blankItem()] }))}><Plus className="h-3.5 w-3.5" aria-hidden="true" />Add medicine</button>}>
          {form.errors.items && <p role="alert" className="mb-3 text-sm text-rose-600 dark:text-rose-300">{form.errors.items}</p>}
          <ul className="space-y-4">
            {v.items.map((it, i) => (
              <li key={i} className="rounded-lg border border-line bg-elevated p-4">
                <div className="mb-3 flex items-center justify-between"><p className="text-sm font-semibold">Medicine {i + 1}</p>
                  <IconButton label={`Remove medicine ${i + 1}`} icon={Trash2} tone="danger" size="sm" disabled={v.items.length === 1} onClick={() => form.setValues((s) => ({ ...s, items: s.items.filter((_, j) => j !== i) }))} /></div>
                <div className="grid gap-3 sm:grid-cols-6">
                  <TextField className="sm:col-span-3" label="Medicine name" required value={it.medicine_name} error={itemErr[i]?.medicine_name} onChange={(e) => setItem(i, 'medicine_name', e.target.value)} />
                  <TextField className="sm:col-span-3" label="Dosage" required placeholder="e.g. 1 tablet" value={it.dosage} error={itemErr[i]?.dosage} onChange={(e) => setItem(i, 'dosage', e.target.value)} />
                  <TextField className="sm:col-span-3" label="Frequency" required placeholder="e.g. Twice daily" value={it.frequency} error={itemErr[i]?.frequency} onChange={(e) => setItem(i, 'frequency', e.target.value)} />
                  <TextField className="sm:col-span-2" label="Duration (days)" type="number" min="1" max="365" required value={it.duration_days} error={itemErr[i]?.duration_days} onChange={(e) => setItem(i, 'duration_days', e.target.value)} />
                  <TextField className="sm:col-span-1" label="Quantity" type="number" min="1" required value={it.quantity} error={itemErr[i]?.quantity} onChange={(e) => setItem(i, 'quantity', e.target.value)} />
                </div>
              </li>
            ))}
          </ul>
        </Section>
        <div className="flex flex-wrap justify-end gap-2">
          <Link to={editing ? `/prescriptions/${id}` : '/prescriptions'} className="btn btn-secondary">Cancel</Link>
          <button type="submit" className="btn btn-primary" disabled={form.saving}><Save className="h-4 w-4" aria-hidden="true" />{form.saving ? 'Saving…' : editing ? 'Save changes' : 'Create prescription'}</button>
        </div>
      </form>
    </>
  );
}
