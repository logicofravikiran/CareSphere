import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Plus, Layers, Building2, Wallet, User, Eye, Pencil, Trash2, BedDouble, Hospital } from 'lucide-react';
import PageHeader from '../../components/common/PageHeader';
import RecordCard from '../../components/cards/RecordCard';
import FormDrawer from '../../components/common/FormDrawer';
import { Drawer } from '../../components/dialogs/Overlay';
import { StatusBadge } from '../../components/common/Badges';
import { SearchInput, FilterSelect, Toolbar } from '../../components/common/Controls';
import { CardList, DetailGrid, Section } from '../../components/common/Layout';
import { TextField, SelectField } from '../../components/common/Fields';
import { useData } from '../../context/DataContext';
import { useConfirm } from '../../context/ConfirmContext';
import { useToast } from '../../context/ToastContext';
import { useRun } from '../../hooks/useRun';
import { useForm } from '../../hooks/useForm';
import { useListView } from '../../hooks/useListView';
import { useQueryAction } from '../../hooks/useQueryAction';
import { useSearchParams } from 'react-router-dom';
import { ROOM_TYPES } from '../../utils/constants';
import { fmtDate, fmtDateTime, idLabel, money, plural } from '../../utils/format';

const TILE = { AVAILABLE: 'tone-success', OCCUPIED: 'tone-violet', MAINTENANCE: 'tone-warning' };

function RoomDrawer({ room, onClose }) {
  const { db, actions } = useData();
  const toast = useToast();
  const form = useForm({ room_number: room?.room_number || '', room_type: room?.room_type || '', department_id: room?.department_id ?? '', floor_no: room?.floor_no ?? '', daily_rate: room?.daily_rate ?? '', room_status: room?.room_status || 'AVAILABLE' });
  const types = [...new Set([...ROOM_TYPES, room?.room_type].filter(Boolean))];
  const save = async (v) => { const r = await actions.rooms.save(v, room?.room_id ?? null); form.markClean(); toast.success(`Room ${r.room_number} was ${room ? 'updated' : 'added'}.`); onClose(); };
  return (
    <FormDrawer onClose={onClose} title={room ? `Edit room ${room.room_number}` : 'Add room'} subtitle={room ? idLabel('rooms', room.room_id) : 'Create a new room'} form={form} onSave={save} submitLabel={room ? 'Save changes' : 'Add room'}>
      <TextField label="Room number" required {...form.bind('room_number')} />
      <SelectField label="Room type" required placeholder="Select type" options={types} {...form.bind('room_type')} />
      <SelectField label="Department" required placeholder="Select department" options={db.departments.map((d) => ({ value: d.department_id, label: d.department_name }))} {...form.bind('department_id')} />
      <div className="grid gap-4 sm:grid-cols-2">
        <TextField label="Floor" type="number" min="0" required {...form.bind('floor_no')} />
        <TextField label="Daily rate (₹)" type="number" min="0" step="50" required {...form.bind('daily_rate')} />
      </div>
      <SelectField label="Room status" options={[{ value: 'AVAILABLE', label: 'Available' }, { value: 'MAINTENANCE', label: 'Under maintenance' }]} hint="Occupancy is derived from active admissions, so an occupied room can't be set to maintenance." {...form.bind('room_status')} />
    </FormDrawer>
  );
}

function RoomDetail({ info, onClose, onEdit }) {
  const { L } = useData();
  const { room, status, admission, patient, department } = info;
  const history = [...(L.admissionsByRoom.get(room.room_id) || [])].sort((a, b) => b.admitted_at.localeCompare(a.admitted_at));
  return (
    <Drawer open onClose={onClose} title={`Room ${room.room_number}`} subtitle={`${idLabel('rooms', room.room_id)} · ${room.room_type}`} width="lg"
      footer={<>{status === 'AVAILABLE' && <Link className="btn btn-secondary" to={`/admissions/new?room=${room.room_id}`}><Hospital className="h-4 w-4" aria-hidden="true" />Admit patient here</Link>}<button className="btn btn-primary" onClick={onEdit}><Pencil className="h-4 w-4" aria-hidden="true" />Edit room</button></>}>
      <div className="mb-5"><StatusBadge kind="room" value={status} /></div>
      <DetailGrid items={[{ label: 'Department', value: department?.department_name }, { label: 'Floor', value: room.floor_no }, { label: 'Daily rate', value: money(room.daily_rate) }, { label: 'Stored status', value: room.room_status }]} />
      {admission && patient && (
        <div className="mt-6 rounded-lg border border-line bg-elevated p-4"><p className="section-title mb-1">Current occupant</p><Link className="link" to={`/patients/${patient.patient_id}`}>{L.patientName(patient.patient_id)}</Link><p className="mt-0.5 text-sm text-muted">Admitted {fmtDateTime(admission.admitted_at)} · {admission.admission_reason}</p><Link className="link mt-2 inline-block text-sm" to={`/admissions/${admission.admission_id}`}>Open admission</Link></div>
      )}
      <h3 className="mb-2 mt-6 text-sm font-semibold">Admission history ({history.length})</h3>
      {history.length === 0 ? <p className="text-sm text-muted">No admissions yet.</p> : (
        <ul className="divide-y divide-line rounded-lg border border-line">{history.slice(0, 10).map((a) => <li key={a.admission_id}><Link to={`/admissions/${a.admission_id}`} className="flex items-center justify-between gap-3 px-3 py-2.5 hover:bg-elevated"><span className="min-w-0"><span className="block truncate text-sm font-medium">{L.patientName(a.patient_id)}</span><span className="block text-xs text-muted">{fmtDate(a.admitted_at)} → {a.discharged_at ? fmtDate(a.discharged_at) : 'present'}</span></span><StatusBadge kind="admission" value={a.admission_status} /></Link></li>)}</ul>
      )}
    </Drawer>
  );
}

export default function RoomsPage() {
  const { db, L, actions } = useData();
  const confirm = useConfirm();
  const run = useRun();
  const [params] = useSearchParams();
  const [editing, setEditing] = useState(null);
  const [viewingId, setViewingId] = useState(null);
  useQueryAction('add', () => setEditing('new'));

  const infos = useMemo(() => db.rooms.map((r) => L.roomInfo(r)), [db.rooms, L]);
  const view = useListView(infos, {
    search: (i) => `${i.room.room_number} ${idLabel('rooms', i.room.room_id)} ${i.room.room_type} ${i.department?.department_name || ''} ${i.patient ? L.patientName(i.patient.patient_id) : ''}`,
    filters: { dept: (i, v) => String(i.room.department_id) === v, type: (i, v) => i.room.room_type === v, status: (i, v) => i.status === v, floor: (i, v) => String(i.room.floor_no) === v },
    sorters: { number: (a, b) => a.room.room_number.localeCompare(b.room.room_number, undefined, { numeric: true }), rate: (a, b) => b.room.daily_rate - a.room.daily_rate, floor: (a, b) => a.room.floor_no - b.room.floor_no || a.room.room_number.localeCompare(b.room.room_number, undefined, { numeric: true }) },
    defaultSort: 'number', initial: params.get('status') ? { status: params.get('status') } : {},
  });
  const types = [...new Set(db.rooms.map((r) => r.room_type))].sort();
  const floors = [...new Set(db.rooms.map((r) => r.floor_no))].sort((a, b) => a - b);
  const counts = { AVAILABLE: 0, OCCUPIED: 0, MAINTENANCE: 0 }; infos.forEach((i) => { counts[i.status] += 1; });
  const viewing = viewingId ? infos.find((i) => i.room.room_id === viewingId) : null;

  const remove = async (room) => {
    if (await confirm({ title: `Delete room ${room.room_number}?`, message: 'Rooms that appear in any admission record cannot be deleted. Set them to maintenance instead.', confirmLabel: 'Delete room', tone: 'danger' })) await run(() => actions.rooms.remove(room.room_id), { success: `Room ${room.room_number} was deleted.` });
  };

  return (
    <>
      <PageHeader title="Rooms" subtitle="Room inventory and live availability. Occupancy comes from active admissions."
        actions={<button className="btn btn-primary" onClick={() => setEditing('new')}><Plus className="h-4 w-4" aria-hidden="true" />Add room</button>} />

      <Section className="mb-6" title="Availability" subtitle={`${counts.OCCUPIED} occupied · ${counts.AVAILABLE} available · ${counts.MAINTENANCE} in maintenance`}>
        {infos.length === 0 ? <p className="text-sm text-muted">No rooms yet.</p> : (
          <>
            <div className="mb-4 flex h-2.5 overflow-hidden rounded-full bg-elevated" role="img" aria-label={`${counts.OCCUPIED} occupied, ${counts.AVAILABLE} available, ${counts.MAINTENANCE} maintenance`}>
              <span className="bg-violet-500" style={{ width: `${(counts.OCCUPIED / infos.length) * 100}%` }} /><span className="ml-0.5 bg-emerald-500" style={{ width: `${(counts.AVAILABLE / infos.length) * 100}%` }} /><span className="ml-0.5 bg-amber-500" style={{ width: `${(counts.MAINTENANCE / infos.length) * 100}%` }} />
            </div>
            <div className="space-y-3">
              {floors.map((f) => (
                <div key={f} className="flex items-start gap-3"><span className="w-14 shrink-0 pt-1.5 text-xs font-medium text-muted">Floor {f}</span>
                  <div className="flex flex-wrap gap-1.5">{infos.filter((i) => i.room.floor_no === f).sort((a, b) => a.room.room_number.localeCompare(b.room.room_number, undefined, { numeric: true })).map((i) => (
                    <button key={i.room.room_id} type="button" onClick={() => setViewingId(i.room.room_id)} aria-label={`Room ${i.room.room_number}, ${i.status.toLowerCase()}`} title={`${i.room.room_type} · ${i.status.toLowerCase()}`}
                      className={`h-9 min-w-[3rem] rounded-lg px-2 text-xs font-semibold ring-1 ring-inset transition-transform hover:-translate-y-px ${TILE[i.status]}`}>{i.room.room_number}</button>
                  ))}</div></div>
              ))}
            </div>
            <div className="mt-4 flex flex-wrap gap-4 text-xs text-muted">{[['Available', 'bg-emerald-500'], ['Occupied', 'bg-violet-500'], ['Maintenance', 'bg-amber-500']].map(([l, c]) => <span key={l} className="inline-flex items-center gap-1.5"><span className={`h-2.5 w-2.5 rounded-sm ${c}`} aria-hidden="true" />{l}</span>)}</div>
          </>
        )}
      </Section>

      <Toolbar hasActive={view.hasActive} onClear={view.clear} summary={plural(view.total, 'room')}>
        <SearchInput className="lg:w-64" value={view.q} onChange={view.setQuery} placeholder="Search room, type, patient…" label="Search rooms" />
        <FilterSelect label="Department" value={view.filters.dept} onChange={(v) => view.setFilter('dept', v)} options={db.departments.map((d) => ({ value: d.department_id, label: d.department_name }))} allLabel="All departments" />
        <FilterSelect label="Room type" value={view.filters.type} onChange={(v) => view.setFilter('type', v)} options={types} allLabel="All types" />
        <FilterSelect label="Status" value={view.filters.status} onChange={(v) => view.setFilter('status', v)} options={[{ value: 'AVAILABLE', label: 'Available' }, { value: 'OCCUPIED', label: 'Occupied' }, { value: 'MAINTENANCE', label: 'Maintenance' }]} allLabel="All statuses" />
        <FilterSelect label="Floor" value={view.filters.floor} onChange={(v) => view.setFilter('floor', v)} options={floors.map((f) => ({ value: f, label: `Floor ${f}` }))} allLabel="All floors" />
        <label className="flex items-center gap-2 text-sm text-muted lg:ml-auto"><span>Sort by</span><select aria-label="Sort rooms" className="input w-auto" value={view.sort} onChange={(e) => view.setSort(e.target.value)}><option value="number">Room number</option><option value="floor">Floor</option><option value="rate">Daily rate</option></select></label>
      </Toolbar>
      <CardList view={view} empty={{ icon: BedDouble, title: 'No rooms', message: 'Add rooms so patients can be admitted.', action: <button className="btn btn-primary" onClick={() => setEditing('new')}>Add room</button> }}
        render={(i) => (
          <RecordCard key={i.room.room_id} onClick={() => setViewingId(i.room.room_id)} eyebrow={idLabel('rooms', i.room.room_id)} title={`Room ${i.room.room_number}`} subtitle={i.room.room_type}
            avatar={<span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-lg ring-1 ring-inset ${TILE[i.status]}`}><BedDouble className="h-5 w-5" aria-hidden="true" /></span>} badges={<StatusBadge kind="room" value={i.status} />}
            meta={[{ icon: Building2, value: i.department?.department_name || '—' }, { icon: Layers, label: 'Floor', value: i.room.floor_no }, { icon: Wallet, value: `${money(i.room.daily_rate)} / day` }, i.patient && { icon: User, label: 'Patient', value: L.patientName(i.patient.patient_id) }]}
            actions={[{ label: 'View room', icon: Eye, onClick: () => setViewingId(i.room.room_id) }, { label: 'Edit room', icon: Pencil, onClick: () => setEditing(i.room) }, { label: 'Delete room', icon: Trash2, tone: 'danger', onClick: () => remove(i.room) }]} />
        )} />
      {editing && <RoomDrawer room={editing === 'new' ? null : editing} onClose={() => setEditing(null)} />}
      {viewing && !editing && <RoomDetail info={viewing} onClose={() => setViewingId(null)} onEdit={() => setEditing(viewing.room)} />}
    </>
  );
}
