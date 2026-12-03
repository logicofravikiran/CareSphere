import { Link, useParams } from 'react-router-dom';
import { Pencil, Pill, User } from 'lucide-react';
import PageHeader from '../../components/common/PageHeader';
import { Section, DetailGrid, NotFoundCard } from '../../components/common/Layout';
import { StatusBadge } from '../../components/common/Badges';
import { useData } from '../../context/DataContext';
import { useCrumb } from '../../context/BreadcrumbContext';
import { followUpState } from '../../utils/dashboard';
import { fmtDate, fmtDateTime, idLabel } from '../../utils/format';

export default function MedicalRecordDetailPage() {
  const { id } = useParams();
  const { L } = useData();
  const r = L.record.get(Number(id));
  useCrumb(r ? idLabel('medicalRecords', r.record_id) : null);
  if (!r) return <NotFoundCard what="Medical record" backTo="/medical-records" backLabel="Back to records" />;
  const c = L.recordCtx(r);
  const fu = followUpState(L, r);
  return (
    <>
      <PageHeader title={r.diagnosis} subtitle={`${idLabel('medicalRecords', r.record_id)} · recorded ${fmtDateTime(r.recorded_at)}`}
        actions={<>
          {c.patient && <Link className="btn btn-secondary" to={`/patients/${c.patient.patient_id}?tab=records`}><User className="h-4 w-4" aria-hidden="true" />Patient history</Link>}
          <Link className="btn btn-secondary" to={`/medical-records/${r.record_id}/edit`}><Pencil className="h-4 w-4" aria-hidden="true" />Edit</Link>
          <Link className="btn btn-primary" to={`/prescriptions/new?record=${r.record_id}`}><Pill className="h-4 w-4" aria-hidden="true" />Create prescription</Link>
        </>} />
      <div className="grid gap-5 lg:grid-cols-3">
        <Section title="Clinical details" className="lg:col-span-2">
          <DetailGrid cols={1} items={[{ label: 'Diagnosis', value: r.diagnosis }, { label: 'Symptoms', value: r.symptoms }, { label: 'Treatment notes', value: r.treatment_notes || '—' },
            { label: 'Follow-up', value: r.follow_up_date ? <span className="inline-flex flex-wrap items-center gap-2">{fmtDate(r.follow_up_date)}{fu !== 'none' && <StatusBadge kind="followup" value={fu} />}</span> : 'Not required' }]} />
        </Section>
        <div className="space-y-5">
          <Section title="Linked appointment"><DetailGrid cols={1} items={[
            { label: 'Appointment', value: <Link className="link" to={`/appointments?open=${r.appointment_id}`}>{idLabel('appointments', r.appointment_id)}</Link> },
            { label: 'Patient', value: c.patient ? <Link className="link" to={`/patients/${c.patient.patient_id}`}>{L.patientName(c.patient.patient_id)}</Link> : '—' },
            { label: 'Doctor', value: c.doctor ? <Link className="link" to={`/doctors/${c.doctor.doctor_id}`}>{L.doctorName(c.doctor.doctor_id)}</Link> : '—' },
            { label: 'Visit date', value: c.appointment ? fmtDateTime(c.appointment.appointment_at) : '—' }]} /></Section>
          <Section title={`Prescriptions (${c.prescriptions.length})`} flush>
            {c.prescriptions.length === 0 ? <p className="p-4 text-sm text-muted">No prescriptions issued for this record.</p> : (
              <ul className="divide-y divide-line">{c.prescriptions.map((x) => <li key={x.prescription_id}><Link to={`/prescriptions/${x.prescription_id}`} className="block px-4 py-3 hover:bg-elevated"><span className="block text-sm font-medium">{idLabel('prescriptions', x.prescription_id)}</span><span className="text-xs text-muted">{(L.itemsByRx.get(x.prescription_id) || []).length} medicines · {fmtDate(x.prescribed_at)}</span></Link></li>)}</ul>
            )}
          </Section>
        </div>
      </div>
    </>
  );
}
