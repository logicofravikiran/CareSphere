import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { CalendarPlus, CalendarDays, LayoutGrid, List, Clock, Stethoscope, FileText, CheckCircle2, UserX, CalendarClock, XCircle, Eye, ClipboardList } from 'lucide-react';
import PageHeader from '../../components/common/PageHeader';
import RecordCard from '../../components/cards/RecordCard';
import Avatar from '../../components/common/Avatar';
import { StatusBadge } from '../../components/common/Badges';
import { SearchInput, FilterSelect, Toolbar, Segmented, DateRange } from '../../components/common/Controls';
import { CardList } from '../../components/common/Layout';
import { IconButton } from '../../components/common/Tooltip';
import AppointmentDrawer from '../../features/appointments/AppointmentDrawer';
import AppointmentDetail from '../../features/appointments/AppointmentDetail';
import AppointmentCalendar from '../../features/appointments/AppointmentCalendar';
import { useAppointmentActions } from '../../features/appointments/useAppointmentActions';
import { useData } from '../../context/DataContext';
import { useListView } from '../../hooks/useListView';
import { useQueryAction } from '../../hooks/useQueryAction';
import { prefs } from '../../utils/storage';
import { APPT_STATUSES, APPT_LABEL } from '../../utils/constants';
import { fmtDate, fmtTime, idLabel, plural, toDateStr, doctorName, fullName } from '../../utils/format';

const SORTERS = {
  soonest: (a, b) => a.appointment_at.localeCompare(b.appointment_at),
  latest: (a, b) => b.appointment_at.localeCompare(a.appointment_at),
  patient: (a, b) => 0,
};

function ListRow({ a, L, onOpen, act, onReschedule }) {
  const scheduled = a.status === 'Scheduled';
  return (
    <div className="card flex flex-col gap-2 p-3 sm:flex-row sm:items-center sm:gap-4">
      <button type="button" onClick={() => onOpen(a)} className="flex min-w-0 flex-1 items-center gap-3 text-left">
        <span className="w-24 shrink-0 text-sm"><span className="block font-semibold">{fmtDate(a.appointment_at)}</span><span className="text-xs text-muted">{fmtTime(a.appointment_at)}</span></span>
        <span className="min-w-0 flex-1"><span className="block truncate text-sm font-medium">{L.patientName(a.patient_id)}</span><span className="block truncate text-xs text-muted">{L.doctorName(a.doctor_id)} · {a.reason}</span></span>
      </button>
      <div className="flex items-center justify-between gap-2 sm:justify-end">
        <StatusBadge kind="appointment" value={a.status} />
        <div className="flex">
          <IconButton size="sm" label="View details" icon={Eye} onClick={() => onOpen(a)} />
          {scheduled && <><IconButton size="sm" tone="success" label="Mark completed" icon={CheckCircle2} onClick={() => act.complete(a)} /><IconButton size="sm" label="Reschedule" icon={CalendarClock} onClick={() => onReschedule(a)} /><IconButton size="sm" tone="danger" label="Cancel appointment" icon={XCircle} onClick={() => act.cancel(a)} /></>}
        </div>
      </div>
    </div>
  );
}

export default function AppointmentsPage() {
  const { db, L } = useData();
  const [params, setParams] = useSearchParams();
  const act = useAppointmentActions();
  const [mode, setModeState] = useState(() => prefs.get('apptView', 'cards'));
  const setMode = (m) => { setModeState(m); prefs.set('apptView', m); };
  const [booking, setBooking] = useState(null); // null | {defaults}
  const [resched, setResched] = useState(null);
  const [openId, setOpenId] = useState(() => Number(params.get('open')) || null);
  useQueryAction('book', (p) => setBooking({ patient: p.get('patient') || '', doctor: p.get('doctor') || '', date: p.get('date') || '', time: p.get('time') || '' }));
  const today = toDateStr(new Date());
  const when = params.get('when');

  const view = useListView(db.appointments, {
    search: (a) => `${L.patientName(a.patient_id)} ${L.doctorName(a.doctor_id)} ${a.status} ${APPT_LABEL[a.status]} ${a.reason} ${idLabel('appointments', a.appointment_id)}`,
    filters: {
      status: (a, v) => a.status === v, doctor: (a, v) => String(a.doctor_id) === v,
      from: (a, v) => a.appointment_at.slice(0, 10) >= v, to: (a, v) => a.appointment_at.slice(0, 10) <= v,
      when: (a, v) => (v === 'today' ? a.appointment_at.slice(0, 10) === today : v === 'upcoming' ? a.appointment_at.slice(0, 10) > today && a.status === 'Scheduled' : a.appointment_at.slice(0, 10) < today),
    },
    sorters: { ...SORTERS, patient: (a, b) => L.patientName(a.patient_id).localeCompare(L.patientName(b.patient_id)) },
    defaultSort: when === 'today' || when === 'upcoming' ? 'soonest' : 'latest', initial: when ? { when } : {},
  });
  const opened = openId ? L.appointment.get(openId) : null;
  const closeDetail = () => { setOpenId(null); if (params.get('open')) { const n = new URLSearchParams(params); n.delete('open'); setParams(n, { replace: true }); } };
  const clearAll = () => { view.clear(); if (when) setParams({}, { replace: true }); };
  const whenLabel = { today: 'Today', upcoming: 'Upcoming', past: 'Past' };

  return (
    <>
      <PageHeader title="Appointments" subtitle="Schedule, reschedule and track patient visits."
        actions={<button className="btn btn-primary" onClick={() => setBooking({})}><CalendarPlus className="h-4 w-4" aria-hidden="true" />Book appointment</button>} />
      <Toolbar hasActive={view.hasActive} onClear={clearAll} summary={plural(view.total, 'appointment')}>
        <SearchInput className="lg:w-72" value={view.q} onChange={view.setQuery} placeholder="Search patient, doctor, status, reason…" label="Search appointments" />
        <FilterSelect label="Status" value={view.filters.status} onChange={(v) => view.setFilter('status', v)} options={APPT_STATUSES.map((s) => ({ value: s, label: APPT_LABEL[s] }))} allLabel="All statuses" />
        <FilterSelect label="Doctor" value={view.filters.doctor} onChange={(v) => view.setFilter('doctor', v)} options={db.doctors.map((d) => ({ value: d.doctor_id, label: doctorName(d) }))} allLabel="All doctors" />
        <FilterSelect label="When" value={view.filters.when} onChange={(v) => view.setFilter('when', v)} options={Object.entries(whenLabel).map(([value, label]) => ({ value, label }))} allLabel="Any time" />
        <DateRange from={view.filters.from} to={view.filters.to} onFrom={(v) => view.setFilter('from', v)} onTo={(v) => view.setFilter('to', v)} />
        <div className="flex items-center gap-2 lg:ml-auto">
          {mode !== 'calendar' && <select aria-label="Sort appointments" className="input w-auto" value={view.sort} onChange={(e) => view.setSort(e.target.value)}><option value="latest">Latest first</option><option value="soonest">Soonest first</option><option value="patient">Patient (A–Z)</option></select>}
          <Segmented label="View" value={mode} onChange={setMode} options={[{ value: 'cards', label: 'Cards', icon: LayoutGrid, hideLabel: true }, { value: 'calendar', label: 'Calendar', icon: CalendarDays, hideLabel: true }, { value: 'list', label: 'List', icon: List, hideLabel: true }]} />
        </div>
      </Toolbar>

      {mode === 'calendar' ? <AppointmentCalendar appointments={view.filtered} onOpen={(a) => setOpenId(a.appointment_id)} onBook={(d) => setBooking(d)} /> : (
        <CardList view={view} grid={mode === 'cards'} empty={{ icon: CalendarDays, title: 'No appointments', message: 'Book the first appointment.', action: <button className="btn btn-primary" onClick={() => setBooking({})}>Book appointment</button> }}
          render={(a) => {
            if (mode === 'list') return <ListRow key={a.appointment_id} a={a} L={L} onOpen={(x) => setOpenId(x.appointment_id)} act={act} onReschedule={setResched} />;
            const scheduled = a.status === 'Scheduled';
            const rec = L.recordByAppointment.get(a.appointment_id);
            return (
              <RecordCard key={a.appointment_id} onClick={() => setOpenId(a.appointment_id)} avatar={<Avatar name={L.patientName(a.patient_id)} seed={a.patient_id} />} eyebrow={idLabel('appointments', a.appointment_id)} title={L.patientName(a.patient_id)} subtitle={L.doctorName(a.doctor_id)}
                badges={<StatusBadge kind="appointment" value={a.status} />}
                meta={[{ icon: Clock, value: `${fmtDate(a.appointment_at)} · ${fmtTime(a.appointment_at)}` }, { icon: Stethoscope, value: L.deptName(L.doctor.get(a.doctor_id)?.department_id) }, { icon: FileText, value: a.reason }]}
                actions={[
                  { label: 'View details', icon: Eye, onClick: () => setOpenId(a.appointment_id) },
                  scheduled && { label: 'Mark completed', icon: CheckCircle2, tone: 'success', onClick: () => act.complete(a) },
                  scheduled && { label: 'Mark no-show', icon: UserX, tone: 'warning', onClick: () => act.noShow(a) },
                  scheduled && { label: 'Reschedule', icon: CalendarClock, onClick: () => setResched(a) },
                  scheduled && { label: 'Cancel appointment', icon: XCircle, tone: 'danger', onClick: () => act.cancel(a) },
                  a.status === 'Completed' && { label: rec ? 'View medical record' : 'Create medical record', icon: ClipboardList, tone: 'brand', to: rec ? `/medical-records/${rec.record_id}` : `/medical-records/new?appointment=${a.appointment_id}` },
                ]} />
            );
          }} />
      )}
      {mode === 'calendar' && view.total === 0 && <p className="mt-3 text-center text-sm text-muted">No appointments match the current filters.</p>}

      {booking && <AppointmentDrawer defaults={booking} onClose={() => setBooking(null)} />}
      {resched && <AppointmentDrawer appointment={resched} onClose={() => setResched(null)} />}
      {opened && !resched && <AppointmentDetail appointment={opened} onClose={closeDetail} onReschedule={setResched} />}
    </>
  );
}
