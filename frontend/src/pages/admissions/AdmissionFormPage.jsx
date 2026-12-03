import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { Save } from 'lucide-react';
import PageHeader from '../../components/common/PageHeader';
import { Section } from '../../components/common/Layout';
import { TextField, TextAreaField, FormError } from '../../components/common/Fields';
import Combobox from '../../components/common/Combobox';
import { useData } from '../../context/DataContext';
import { useToast } from '../../context/ToastContext';
import { useForm } from '../../hooks/useForm';
import { useUnsavedGuard } from '../../hooks/useUnsavedGuard';
import { toDateTimeInput, fullName, doctorName, idLabel, money } from '../../utils/format';

export default function AdmissionFormPage() {
  const { db, L, actions } = useData();
  const toast = useToast();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const form = useForm({ patient_id: params.get('patient') || '', admitting_doctor_id: '', room_id: params.get('room') || '', admission_reason: '', admitted_at: toDateTimeInput(new Date()) });
  const [type, setType] = useState('');
  useUnsavedGuard(() => form.isDirty());
  const v = form.values;

  const patients = db.patients.map((p) => { const adm = L.activeAdmissionByPatient.get(p.patient_id); return { value: p.patient_id, label: fullName(p), sub: idLabel('patients', p.patient_id), disabled: !!adm, note: adm ? `Already admitted (${L.roomLabel(adm.room_id)})` : undefined }; });
  const doctors = db.doctors.filter((d) => d.is_active).map((d) => ({ value: d.doctor_id, label: doctorName(d), sub: `${d.speciality} · ${L.deptName(d.department_id)}` }));
  const rooms = db.rooms.map((r) => ({ r, i: L.roomInfo(r) })).filter(({ r }) => !type || r.room_type === type).sort((a, b) => (a.i.status === 'AVAILABLE' ? 0 : 1) - (b.i.status === 'AVAILABLE' ? 0 : 1) || a.r.room_number.localeCompare(b.r.room_number, undefined, { numeric: true }));
  const types = [...new Set(db.rooms.map((r) => r.room_type))].sort();

  const save = form.submit(async (vals) => {
    const a = await actions.admissions.admit(vals);
    form.markClean();
    toast.success(`${L.patientName(Number(vals.patient_id))} was admitted to ${L.roomLabel(Number(vals.room_id))}.`);
    navigate(`/admissions/${a.admission_id}`);
  });

  return (
    <>
      <PageHeader title="Admit patient" subtitle="Choose the patient, admitting doctor and an available room." />
      <form onSubmit={save} noValidate className="max-w-4xl space-y-5">
        <FormError message={form.formError} />
        <Section title="Patient & doctor">
          <div className="grid gap-4 sm:grid-cols-2">
            <Combobox label="Patient" required options={patients} value={v.patient_id} onChange={(x) => form.set('patient_id', x)} error={form.errors.patient_id} placeholder="Search patient" />
            <Combobox label="Admitting doctor" required options={doctors} value={v.admitting_doctor_id} onChange={(x) => form.set('admitting_doctor_id', x)} error={form.errors.admitting_doctor_id} placeholder="Search doctor" />
            <TextField label="Admission date & time" type="datetime-local" required max={toDateTimeInput(new Date())} {...form.bind('admitted_at')} />
            <TextAreaField className="sm:col-span-2" label="Admission reason" required rows={2} {...form.bind('admission_reason')} />
          </div>
        </Section>
        <Section title="Room" subtitle="Only available rooms can be selected"
          action={<select aria-label="Filter rooms by type" className="input w-auto" value={type} onChange={(e) => setType(e.target.value)}><option value="">All types</option>{types.map((t) => <option key={t}>{t}</option>)}</select>}>
          <div role="radiogroup" aria-label="Room" className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
            {rooms.map(({ r, i }) => {
              const ok = i.status === 'AVAILABLE'; const sel = String(v.room_id) === String(r.room_id);
              return (
                <button key={r.room_id} type="button" role="radio" aria-checked={sel} disabled={!ok} onClick={() => form.set('room_id', r.room_id)}
                  className={`rounded-lg border p-3 text-left transition-colors ${sel ? 'border-brand bg-brand-soft' : 'border-line bg-surface hover:border-brand/50'} ${!ok ? 'cursor-not-allowed opacity-50 hover:border-line' : ''}`}>
                  <span className="flex items-center justify-between"><span className="font-semibold">Room {r.room_number}</span><span className={`badge tone-${ok ? 'success' : i.status === 'OCCUPIED' ? 'violet' : 'warning'}`}>{i.status === 'AVAILABLE' ? 'Available' : i.status === 'OCCUPIED' ? 'Occupied' : 'Maintenance'}</span></span>
                  <span className="mt-1 block text-xs text-muted">{r.room_type} · Floor {r.floor_no} · {money(r.daily_rate)}/day</span>
                </button>
              );
            })}
          </div>
          {form.errors.room_id && <p role="alert" className="mt-3 text-sm text-rose-600 dark:text-rose-300">{form.errors.room_id}</p>}
        </Section>
        <div className="flex flex-wrap justify-end gap-2">
          <Link to="/admissions" className="btn btn-secondary">Cancel</Link>
          <button type="submit" className="btn btn-primary" disabled={form.saving}><Save className="h-4 w-4" aria-hidden="true" />{form.saving ? 'Admitting…' : 'Admit patient'}</button>
        </div>
      </form>
    </>
  );
}
