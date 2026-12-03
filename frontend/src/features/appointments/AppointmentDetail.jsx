import { Link } from 'react-router-dom';
import { CheckCircle2, UserX, CalendarClock, XCircle, ClipboardList, FilePlus2 } from 'lucide-react';
import { Drawer } from '../../components/dialogs/Overlay';
import { DetailGrid } from '../../components/common/Layout';
import { StatusBadge } from '../../components/common/Badges';
import { useData } from '../../context/DataContext';
import { useAppointmentActions } from './useAppointmentActions';
import { fmtDateTime, fmtDate, idLabel, calcAge } from '../../utils/format';

export default function AppointmentDetail({ appointment: a, onClose, onReschedule }) {
  const { L } = useData();
  const act = useAppointmentActions();
  const patient = L.patient.get(a.patient_id);
  const doctor = L.doctor.get(a.doctor_id);
  const record = L.recordByAppointment.get(a.appointment_id);
  const scheduled = a.status === 'Scheduled';
  const after = (fn) => async () => { const r = await fn(a); if (r?.ok) onClose(); };
  return (
    <Drawer open onClose={onClose} title={`Appointment ${idLabel('appointments', a.appointment_id)}`} subtitle={fmtDateTime(a.appointment_at)} width="lg"
      footer={scheduled && (
        <>
          <button className="btn btn-secondary" onClick={() => { onClose(); onReschedule(a); }}><CalendarClock className="h-4 w-4" aria-hidden="true" />Reschedule</button>
          <button className="btn btn-danger-soft" onClick={after(act.cancel)}><XCircle className="h-4 w-4" aria-hidden="true" />Cancel</button>
          <button className="btn btn-secondary" onClick={after(act.noShow)}><UserX className="h-4 w-4" aria-hidden="true" />No-show</button>
          <button className="btn btn-primary" onClick={after(act.complete)}><CheckCircle2 className="h-4 w-4" aria-hidden="true" />Complete</button>
        </>
      )}>
      <div className="mb-5"><StatusBadge kind="appointment" value={a.status} /></div>
      <DetailGrid items={[
        { label: 'Patient', value: patient ? <Link className="link" to={`/patients/${patient.patient_id}`}>{L.patientName(patient.patient_id)}</Link> : '—' },
        { label: 'Patient details', value: patient ? `${calcAge(patient.date_of_birth)} yrs · ${patient.gender} · ${patient.phone}` : '—' },
        { label: 'Doctor', value: doctor ? <Link className="link" to={`/doctors/${doctor.doctor_id}`}>{L.doctorName(doctor.doctor_id)}</Link> : '—' },
        { label: 'Department', value: doctor ? L.deptName(doctor.department_id) : '—' },
        { label: 'Date & time', value: fmtDateTime(a.appointment_at) }, { label: 'Booked on', value: fmtDate(a.created_at) },
        { label: 'Reason', value: a.reason, wide: true },
      ]} />
      {a.status === 'Completed' && (
        <div className="mt-6 rounded-lg border border-line bg-elevated p-4">
          <p className="section-title mb-2">Medical record</p>
          {record ? <Link className="btn btn-secondary" to={`/medical-records/${record.record_id}`}><ClipboardList className="h-4 w-4" aria-hidden="true" />View record: {record.diagnosis}</Link>
            : <><p className="mb-3 text-sm text-muted">This completed visit has no medical record yet.</p><Link className="btn btn-primary" to={`/medical-records/new?appointment=${a.appointment_id}`}><FilePlus2 className="h-4 w-4" aria-hidden="true" />Create medical record</Link></>}
        </div>
      )}
    </Drawer>
  );
}
