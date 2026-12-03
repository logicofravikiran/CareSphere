import { useMemo } from 'react';
import FormDrawer from '../../components/common/FormDrawer';
import Combobox from '../../components/common/Combobox';
import TimeSlotPicker from '../../components/common/TimeSlotPicker';
import { TextField, TextAreaField } from '../../components/common/Fields';
import { useData } from '../../context/DataContext';
import { useToast } from '../../context/ToastContext';
import { useForm } from '../../hooks/useForm';
import { busySlots, patientBusySlots, timeSlots } from '../../utils/scheduling';
import { toDateStr, toDateInput, timeOf, fullName, doctorName, idLabel, fmtDateTime, addDays } from '../../utils/format';
import { SCHEDULE } from '../../utils/constants';

/** Book a new appointment, or reschedule an existing one (patient is then fixed). */
export default function AppointmentDrawer({ appointment, defaults = {}, onClose }) {
  const { db, L, actions } = useData();
  const toast = useToast();
  const resched = !!appointment;
  const form = useForm({
    patient_id: appointment?.patient_id ?? defaults.patient ?? '', doctor_id: appointment?.doctor_id ?? defaults.doctor ?? '',
    date: appointment ? toDateInput(appointment.appointment_at) : defaults.date || '', time: appointment ? timeOf(appointment.appointment_at) : defaults.time || '', reason: appointment?.reason || '',
  });
  const v = form.values;
  const today = toDateStr(new Date());

  const patientOptions = db.patients.map((p) => ({ value: p.patient_id, label: fullName(p), sub: idLabel('patients', p.patient_id) }));
  const doctorOptions = db.doctors.filter((d) => d.is_active || d.doctor_id === appointment?.doctor_id).map((d) => ({ value: d.doctor_id, label: doctorName(d), sub: `${d.speciality} · ${L.deptName(d.department_id)}`, disabled: !d.is_active, note: d.is_active ? undefined : 'Inactive' }));

  const slots = useMemo(() => {
    const exId = appointment?.appointment_id ?? null;
    const dBusy = v.doctor_id && v.date ? busySlots(db.appointments, v.doctor_id, v.date, exId) : new Set();
    const pBusy = v.patient_id && v.date ? patientBusySlots(db.appointments, v.patient_id, v.date, exId) : new Set();
    const now = new Date(); const nowHm = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
    return timeSlots().map((t) => {
      let reason = null;
      if (v.date && v.date < today) reason = 'In the past';
      else if (v.date === today && t <= nowHm) reason = 'Already passed';
      else if (dBusy.has(t)) reason = 'Doctor is booked';
      else if (pBusy.has(t)) reason = 'Patient has another appointment';
      return { time: t, disabled: !!reason, reason };
    });
  }, [db.appointments, v.doctor_id, v.patient_id, v.date, appointment, today]);

  const save = async (vals) => {
    if (resched) await actions.appointments.reschedule(appointment.appointment_id, { doctor_id: vals.doctor_id, date: vals.date, time: vals.time, reason: vals.reason });
    else await actions.appointments.book(vals);
    form.markClean();
    toast.success(resched ? 'Appointment rescheduled.' : 'Appointment booked.');
    onClose();
  };

  return (
    <FormDrawer onClose={onClose} width="lg" title={resched ? 'Reschedule appointment' : 'Book appointment'} subtitle={resched ? `${L.patientName(appointment.patient_id)} · currently ${fmtDateTime(appointment.appointment_at)}` : 'Choose a patient, doctor and an available time'}
      form={form} onSave={save} submitLabel={resched ? 'Reschedule' : 'Book appointment'}>
      {resched ? (
        <div className="rounded-lg border border-line bg-elevated px-3.5 py-3 text-sm"><span className="text-muted">Patient: </span><span className="font-medium">{L.patientName(appointment.patient_id)}</span></div>
      ) : <Combobox label="Patient" required options={patientOptions} placeholder="Search patient by name or ID" value={v.patient_id} onChange={(x) => form.set('patient_id', x)} error={form.errors.patient_id} />}
      <Combobox label="Doctor" required options={doctorOptions} placeholder="Search doctor or specialty" value={v.doctor_id} onChange={(x) => form.set('doctor_id', x)} error={form.errors.doctor_id} hint="Only active doctors can receive appointments." />
      <TextField label="Date" type="date" required min={today} max={toDateStr(addDays(new Date(), SCHEDULE.maxDaysAhead))} {...form.bind('date')} />
      {v.date && v.doctor_id ? <TimeSlotPicker slots={slots} value={v.time} onChange={(t) => form.set('time', t)} error={form.errors.time} required /> : (
        <p className="rounded-lg border border-dashed border-line px-3.5 py-3 text-sm text-muted">Select a doctor and date to see available time slots.{form.errors.time && <span className="mt-1 block text-rose-600 dark:text-rose-300">{form.errors.time}</span>}</p>
      )}
      <TextAreaField label="Reason for visit" required rows={3} maxLength={200} placeholder="e.g. Follow-up consultation" {...form.bind('reason')} />
    </FormDrawer>
  );
}
