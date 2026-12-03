import { useSearchParams, Link } from 'react-router-dom';
import { FilePlus2, ClipboardList, Stethoscope, Clock, CalendarCheck, Eye, Pencil, Pill, FileWarning } from 'lucide-react';
import PageHeader from '../../components/common/PageHeader';
import RecordCard from '../../components/cards/RecordCard';
import Avatar from '../../components/common/Avatar';
import { StatusBadge } from '../../components/common/Badges';
import { SearchInput, FilterSelect, Toolbar, DateRange } from '../../components/common/Controls';
import { CardList, Section } from '../../components/common/Layout';
import { useData } from '../../context/DataContext';
import { useListView } from '../../hooks/useListView';
import { followUpState } from '../../utils/dashboard';
import { fmtDate, fmtDateTime, idLabel, plural, doctorName } from '../../utils/format';

export default function MedicalRecordsPage() {
  const { db, L } = useData();
  const [params] = useSearchParams();
  const pending = L.completedWithoutRecord().sort((a, b) => b.appointment_at.localeCompare(a.appointment_at));
  const patientId = params.get('patient');
  const rows = db.medicalRecords.map((r) => ({ r, c: L.recordCtx(r), fu: followUpState(L, r) }));
  const view = useListView(rows, {
    search: ({ r, c }) => `${r.diagnosis} ${r.symptoms} ${idLabel('medicalRecords', r.record_id)} ${c.patient ? L.patientName(c.patient.patient_id) : ''} ${c.doctor ? L.doctorName(c.doctor.doctor_id) : ''}`,
    filters: {
      doctor: ({ c }, v) => String(c.doctor?.doctor_id) === v, followup: ({ fu }, v) => (v === 'any' ? fu !== 'none' : fu === v),
      from: ({ r }, v) => r.recorded_at.slice(0, 10) >= v, to: ({ r }, v) => r.recorded_at.slice(0, 10) <= v, patient: ({ c }, v) => String(c.patient?.patient_id) === v,
    },
    sorters: { newest: (a, b) => b.r.recorded_at.localeCompare(a.r.recorded_at), oldest: (a, b) => a.r.recorded_at.localeCompare(b.r.recorded_at), followup: (a, b) => (a.r.follow_up_date || '9999').localeCompare(b.r.follow_up_date || '9999') },
    defaultSort: 'newest', initial: { ...(params.get('followup') ? { followup: params.get('followup') } : {}), ...(patientId ? { patient: patientId } : {}) },
  });

  return (
    <>
      <PageHeader title="Medical Records" subtitle="Diagnoses and treatment notes, linked to the appointment they came from."
        actions={<Link to="/medical-records/new" className="btn btn-primary"><FilePlus2 className="h-4 w-4" aria-hidden="true" />Add record</Link>} />

      {pending.length > 0 && (
        <Section className="mb-6" title={`Awaiting documentation (${pending.length})`} subtitle="Completed appointments that don't have a medical record yet" flush>
          <ul className="divide-y divide-line">{pending.slice(0, params.get('awaiting') ? 50 : 3).map((a) => (
            <li key={a.appointment_id} className="flex items-center justify-between gap-3 px-4 py-2.5">
              <span className="flex min-w-0 items-center gap-3"><FileWarning className="h-4 w-4 shrink-0 text-amber-600 dark:text-amber-300" aria-hidden="true" /><span className="min-w-0"><span className="block truncate text-sm font-medium">{L.patientName(a.patient_id)}</span><span className="block truncate text-xs text-muted">{fmtDateTime(a.appointment_at)} · {L.doctorName(a.doctor_id)}</span></span></span>
              <Link className="btn btn-secondary btn-sm shrink-0" to={`/medical-records/new?appointment=${a.appointment_id}`}>Create record</Link>
            </li>
          ))}</ul>
          {pending.length > 3 && !params.get('awaiting') && <p className="border-t border-line px-4 py-2 text-xs text-muted">…and {pending.length - 3} more. <Link className="link" to="/medical-records?awaiting=1">Show all</Link></p>}
        </Section>
      )}

      <Toolbar hasActive={view.hasActive} onClear={view.clear} summary={plural(view.total, 'record')}>
        <SearchInput className="lg:w-72" value={view.q} onChange={view.setQuery} placeholder="Search diagnosis, patient, doctor…" label="Search medical records" />
        <FilterSelect label="Doctor" value={view.filters.doctor} onChange={(v) => view.setFilter('doctor', v)} options={db.doctors.map((d) => ({ value: d.doctor_id, label: doctorName(d) }))} allLabel="All doctors" />
        <FilterSelect label="Follow-up" value={view.filters.followup} onChange={(v) => view.setFilter('followup', v)} options={[{ value: 'any', label: 'Has follow-up' }, { value: 'overdue', label: 'Overdue' }, { value: 'due', label: 'Due today' }, { value: 'upcoming', label: 'Upcoming' }, { value: 'booked', label: 'Booked' }, { value: 'none', label: 'None' }]} allLabel="Any follow-up" />
        {patientId && <button type="button" className="badge tone-brand" onClick={() => view.setFilter('patient', '')}>Patient: {L.patientName(Number(patientId))} ×</button>}
        <DateRange label="Recorded" from={view.filters.from} to={view.filters.to} onFrom={(v) => view.setFilter('from', v)} onTo={(v) => view.setFilter('to', v)} />
        <label className="flex items-center gap-2 text-sm text-muted lg:ml-auto"><span>Sort by</span><select aria-label="Sort records" className="input w-auto" value={view.sort} onChange={(e) => view.setSort(e.target.value)}><option value="newest">Newest</option><option value="oldest">Oldest</option><option value="followup">Follow-up date</option></select></label>
      </Toolbar>
      <CardList view={view} empty={{ icon: ClipboardList, title: 'No medical records', message: 'Complete an appointment, then document the visit.' }}
        render={({ r, c, fu }) => (
          <RecordCard key={r.record_id} to={`/medical-records/${r.record_id}`} avatar={<Avatar name={c.patient ? L.patientName(c.patient.patient_id) : '?'} seed={c.patient?.patient_id} />}
            eyebrow={idLabel('medicalRecords', r.record_id)} title={r.diagnosis} subtitle={c.patient ? L.patientName(c.patient.patient_id) : 'Unknown patient'}
            badges={fu !== 'none' && <StatusBadge kind="followup" value={fu} />}
            meta={[{ icon: Stethoscope, value: c.doctor ? L.doctorName(c.doctor.doctor_id) : '—' }, { icon: Clock, label: 'Recorded', value: fmtDate(r.recorded_at) }, r.follow_up_date && { icon: CalendarCheck, label: 'Follow-up', value: fmtDate(r.follow_up_date) }]}
            footer={<span className="text-xs text-muted">{plural(c.prescriptions.length, 'prescription')} · {idLabel('appointments', r.appointment_id)}</span>}
            actions={[{ label: 'View record', icon: Eye, to: `/medical-records/${r.record_id}` }, { label: 'Edit record', icon: Pencil, to: `/medical-records/${r.record_id}/edit` }, { label: 'Create prescription', icon: Pill, tone: 'brand', to: `/prescriptions/new?record=${r.record_id}` }]} />
        )} />
    </>
  );
}
