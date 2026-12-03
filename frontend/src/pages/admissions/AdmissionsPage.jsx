import { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Hospital, BedDouble, Stethoscope, Clock, Eye, ArrowRightLeft, LogOut } from 'lucide-react';
import PageHeader from '../../components/common/PageHeader';
import RecordCard from '../../components/cards/RecordCard';
import Avatar from '../../components/common/Avatar';
import StatCard from '../../components/common/StatCard';
import { StatusBadge } from '../../components/common/Badges';
import { SearchInput, FilterSelect, Toolbar } from '../../components/common/Controls';
import { CardList } from '../../components/common/Layout';
import { DischargeDrawer, TransferDrawer } from '../../features/admissions/AdmissionDrawers';
import { useData } from '../../context/DataContext';
import { useListView } from '../../hooks/useListView';
import { fmtDateTime, idLabel, plural, doctorName } from '../../utils/format';

export default function AdmissionsPage() {
  const { db, L } = useData();
  const [params] = useSearchParams();
  const [discharging, setDischarging] = useState(null);
  const [transferring, setTransferring] = useState(null);
  const statusParam = params.get('status');
  const view = useListView(db.admissions, {
    search: (a) => `${idLabel('admissions', a.admission_id)} ${L.patientName(a.patient_id)} ${L.roomLabel(a.room_id)} ${L.doctorName(a.admitting_doctor_id)} ${a.admission_reason} ${a.admission_status}`,
    filters: { status: (a, v) => a.admission_status === v, doctor: (a, v) => String(a.admitting_doctor_id) === v },
    sorters: { newest: (a, b) => b.admitted_at.localeCompare(a.admitted_at), oldest: (a, b) => a.admitted_at.localeCompare(b.admitted_at), patient: (a, b) => L.patientName(a.patient_id).localeCompare(L.patientName(b.patient_id)) },
    defaultSort: 'newest', initial: statusParam ? { status: statusParam } : {},
  });
  const count = (s) => db.admissions.filter((a) => a.admission_status === s).length;
  const free = db.rooms.filter((r) => L.roomInfo(r).status === 'AVAILABLE').length;

  return (
    <>
      <PageHeader title="Admissions" subtitle="Admit, transfer and discharge patients. Rooms update automatically."
        actions={<Link to="/admissions/new" className="btn btn-primary"><Hospital className="h-4 w-4" aria-hidden="true" />Admit patient</Link>} />
      <div className="mb-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard icon={BedDouble} label="Currently admitted" value={count('ADMITTED')} tone="violet" />
        <StatCard icon={LogOut} label="Discharged" value={count('DISCHARGED')} tone="success" />
        <StatCard icon={ArrowRightLeft} label="Transferred" value={count('TRANSFERRED')} tone="info" hint="Closed by a room transfer" />
        <StatCard icon={BedDouble} label="Rooms available" value={free} hint={`of ${db.rooms.length}`} tone="brand" to="/rooms?status=AVAILABLE" />
      </div>
      <Toolbar hasActive={view.hasActive} onClear={view.clear} summary={plural(view.total, 'admission')}>
        <SearchInput className="lg:w-72" value={view.q} onChange={view.setQuery} placeholder="Search patient, room, ID, reason…" label="Search admissions" />
        <FilterSelect label="Status" value={view.filters.status} onChange={(v) => view.setFilter('status', v)} options={[{ value: 'ADMITTED', label: 'Admitted' }, { value: 'DISCHARGED', label: 'Discharged' }, { value: 'TRANSFERRED', label: 'Transferred' }]} allLabel="All statuses" />
        <FilterSelect label="Doctor" value={view.filters.doctor} onChange={(v) => view.setFilter('doctor', v)} options={db.doctors.map((d) => ({ value: d.doctor_id, label: doctorName(d) }))} allLabel="All doctors" />
        <label className="flex items-center gap-2 text-sm text-muted lg:ml-auto"><span>Sort by</span><select aria-label="Sort admissions" className="input w-auto" value={view.sort} onChange={(e) => view.setSort(e.target.value)}><option value="newest">Newest</option><option value="oldest">Oldest</option><option value="patient">Patient (A–Z)</option></select></label>
      </Toolbar>
      <CardList view={view} empty={{ icon: Hospital, title: 'No admissions', message: 'Admit a patient to an available room.', action: <Link to="/admissions/new" className="btn btn-primary">Admit patient</Link> }}
        render={(a) => {
          const active = a.admission_status === 'ADMITTED';
          return (
            <RecordCard key={a.admission_id} to={`/admissions/${a.admission_id}`} avatar={<Avatar name={L.patientName(a.patient_id)} seed={a.patient_id} />} eyebrow={idLabel('admissions', a.admission_id)} title={L.patientName(a.patient_id)} subtitle={`${L.roomLabel(a.room_id)} · ${L.room.get(a.room_id)?.room_type || ''}`}
              badges={<StatusBadge kind="admission" value={a.admission_status} />}
              meta={[{ icon: Stethoscope, value: L.doctorName(a.admitting_doctor_id) }, { icon: Clock, label: 'Admitted', value: fmtDateTime(a.admitted_at) }, a.discharged_at && { icon: Clock, label: a.admission_status === 'TRANSFERRED' ? 'Transferred' : 'Discharged', value: fmtDateTime(a.discharged_at) }]}
              footer={<span className="line-clamp-1 text-xs text-muted">{a.admission_reason}</span>}
              actions={[{ label: 'View admission', icon: Eye, to: `/admissions/${a.admission_id}` }, active && { label: 'Transfer patient', icon: ArrowRightLeft, onClick: () => setTransferring(a) }, active && { label: 'Discharge patient', icon: LogOut, tone: 'success', onClick: () => setDischarging(a) }]} />
          );
        }} />
      {discharging && <DischargeDrawer admission={discharging} onClose={() => setDischarging(null)} />}
      {transferring && <TransferDrawer admission={transferring} onClose={() => setTransferring(null)} />}
    </>
  );
}
