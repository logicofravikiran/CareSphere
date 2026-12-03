import { useEffect } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { Save } from 'lucide-react';
import PageHeader from '../../components/common/PageHeader';
import { Section, DetailGrid, NotFoundCard } from '../../components/common/Layout';
import { TextField, TextAreaField, FormError } from '../../components/common/Fields';
import Combobox from '../../components/common/Combobox';
import { useData } from '../../context/DataContext';
import { useToast } from '../../context/ToastContext';
import { useForm } from '../../hooks/useForm';
import { useUnsavedGuard } from '../../hooks/useUnsavedGuard';
import { useCrumb } from '../../context/BreadcrumbContext';
import { fmtDateTime, idLabel, toDateInput } from '../../utils/format';

export default function MedicalRecordFormPage() {
  const { id } = useParams();
  const editing = id != null;
  const [params] = useSearchParams();
  const { L, actions } = useData();
  const toast = useToast();
  const navigate = useNavigate();
  const rec = editing ? L.record.get(Number(id)) : null;
  const form = useForm({ appointment_id: params.get('appointment') || '', diagnosis: '', symptoms: '', treatment_notes: '', follow_up_date: '' });
  useCrumb(editing ? 'Edit' : 'New record');
  useUnsavedGuard(() => form.isDirty());
  useEffect(() => { if (rec) form.reset({ appointment_id: rec.appointment_id, diagnosis: rec.diagnosis, symptoms: rec.symptoms, treatment_notes: rec.treatment_notes || '', follow_up_date: rec.follow_up_date || '' }); /* eslint-disable-next-line */ }, [rec?.record_id]);
  if (editing && !rec) return <NotFoundCard what="Medical record" backTo="/medical-records" backLabel="Back to records" />;

  const options = (editing ? [L.appointment.get(rec.appointment_id)] : L.completedWithoutRecord()).filter(Boolean).sort((a, b) => b.appointment_at.localeCompare(a.appointment_at))
    .map((a) => ({ value: a.appointment_id, label: `${L.patientName(a.patient_id)} — ${fmtDateTime(a.appointment_at)}`, sub: `${L.doctorName(a.doctor_id)} · ${idLabel('appointments', a.appointment_id)}` }));
  const appt = form.values.appointment_id ? L.appointment.get(Number(form.values.appointment_id)) : null;
  const patient = appt ? L.patient.get(appt.patient_id) : null;

  const save = form.submit(async (v) => {
    const saved = await actions.medicalRecords.save({ ...v, appointment_id: Number(v.appointment_id) }, editing ? Number(id) : null);
    form.markClean();
    toast.success(editing ? 'Medical record updated.' : 'Medical record created.');
    navigate(`/medical-records/${saved.record_id}`);
  });

  return (
    <>
      <PageHeader title={editing ? `Edit record ${idLabel('medicalRecords', rec.record_id)}` : 'New medical record'} subtitle="Patient and doctor come from the appointment, so they can't drift apart." />
      <form onSubmit={save} noValidate className="max-w-3xl space-y-5">
        <FormError message={form.formError} />
        <Section title="Appointment">
          <Combobox label="Completed appointment" required options={options} value={form.values.appointment_id} onChange={(v) => form.set('appointment_id', v)} disabled={editing} error={form.errors.appointment_id}
            placeholder="Search completed appointments without a record" emptyText="No completed appointments are waiting for a record." hint={editing ? 'The linked appointment cannot be changed.' : undefined} />
          {appt && <div className="mt-4 rounded-lg bg-elevated p-4"><DetailGrid items={[{ label: 'Patient', value: <Link className="link" to={`/patients/${appt.patient_id}`}>{L.patientName(appt.patient_id)}</Link> }, { label: 'Doctor', value: L.doctorName(appt.doctor_id) }, { label: 'Visit', value: fmtDateTime(appt.appointment_at) }, { label: 'Reason for visit', value: appt.reason }]} /></div>}
        </Section>
        <Section title="Clinical notes">
          <div className="space-y-4">
            <TextField label="Diagnosis" required {...form.bind('diagnosis')} />
            <TextAreaField label="Symptoms" required rows={3} {...form.bind('symptoms')} />
            <TextAreaField label="Treatment notes" rows={4} {...form.bind('treatment_notes')} />
            <TextField label="Follow-up date" type="date" min={appt ? toDateInput(appt.appointment_at) : undefined} hint="Optional. Leave empty if no follow-up is needed." {...form.bind('follow_up_date')} />
          </div>
        </Section>
        <div className="flex flex-wrap justify-end gap-2">
          <Link to={editing ? `/medical-records/${id}` : '/medical-records'} className="btn btn-secondary">Cancel</Link>
          <button type="submit" className="btn btn-primary" disabled={form.saving}><Save className="h-4 w-4" aria-hidden="true" />{form.saving ? 'Saving…' : editing ? 'Save changes' : 'Create record'}</button>
        </div>
      </form>
    </>
  );
}
