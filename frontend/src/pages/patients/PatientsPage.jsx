import { useMemo } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { UserPlus, Phone, Mail, MapPin, CalendarPlus, Eye, Pencil, Trash2, Users } from 'lucide-react';
import PageHeader from '../../components/common/PageHeader';
import RecordCard from '../../components/cards/RecordCard';
import Avatar from '../../components/common/Avatar';
import { Badge } from '../../components/common/Badges';
import { SearchInput, FilterSelect, Toolbar } from '../../components/common/Controls';
import { CardList } from '../../components/common/Layout';
import { useData } from '../../context/DataContext';
import { useConfirm } from '../../context/ConfirmContext';
import { useRun } from '../../hooks/useRun';
import { useListView } from '../../hooks/useListView';
import { calcAge, fmtDate, fullName, idLabel, plural } from '../../utils/format';
import { GENDERS } from '../../utils/constants';
import { Link } from 'react-router-dom';

const AGE_GROUPS = [{ value: 'child', label: 'Under 18' }, { value: 'adult', label: '18 – 59' }, { value: 'senior', label: '60 and over' }];
const ageGroup = (p) => { const a = calcAge(p.date_of_birth); return a < 18 ? 'child' : a < 60 ? 'adult' : 'senior'; };

export default function PatientsPage() {
  const { db, L, actions } = useData();
  const confirm = useConfirm();
  const run = useRun();
  const [params] = useSearchParams();
  const navigate = useNavigate();

  const cities = useMemo(() => [...new Set(db.patients.map((p) => p.city))].sort(), [db.patients]);
  const view = useListView(db.patients, {
    search: (p) => `${fullName(p)} ${idLabel('patients', p.patient_id)} ${p.patient_id} ${p.phone} ${p.email || ''}`,
    filters: { gender: (p, v) => p.gender === v, city: (p, v) => p.city === v, age: (p, v) => ageGroup(p) === v },
    sorters: {
      name: (a, b) => fullName(a).localeCompare(fullName(b)),
      newest: (a, b) => b.registered_at.localeCompare(a.registered_at),
      oldest: (a, b) => a.registered_at.localeCompare(b.registered_at),
      ageAsc: (a, b) => calcAge(a.date_of_birth) - calcAge(b.date_of_birth),
      ageDesc: (a, b) => calcAge(b.date_of_birth) - calcAge(a.date_of_birth),
    },
    defaultSort: params.get('sort') === 'newest' ? 'newest' : 'name',
  });

  const remove = async (p) => {
    const ok = await confirm({ title: `Delete ${fullName(p)}?`, message: 'This permanently removes the patient record. Patients with appointments, admissions or bills cannot be deleted.', confirmLabel: 'Delete patient', tone: 'danger' });
    if (ok) await run(() => actions.patients.remove(p.patient_id), { success: `${fullName(p)} was deleted.` });
  };

  return (
    <>
      <PageHeader title="Patients" subtitle="Register patients and open a complete record of their hospital journey."
        actions={<Link to="/patients/new" className="btn btn-primary"><UserPlus className="h-4 w-4" aria-hidden="true" />Register patient</Link>} />
      <Toolbar hasActive={view.hasActive} onClear={view.clear} summary={`${plural(view.total, 'patient')}`}>
        <SearchInput className="lg:w-80" value={view.q} onChange={view.setQuery} placeholder="Search name, ID, phone, email…" label="Search patients" />
        <FilterSelect label="Gender" value={view.filters.gender} onChange={(v) => view.setFilter('gender', v)} options={GENDERS} allLabel="All genders" />
        <FilterSelect label="Age group" value={view.filters.age} onChange={(v) => view.setFilter('age', v)} options={AGE_GROUPS} allLabel="All ages" />
        <FilterSelect label="City" value={view.filters.city} onChange={(v) => view.setFilter('city', v)} options={cities} allLabel="All cities" />
        <label className="flex items-center gap-2 text-sm text-muted lg:ml-auto"><span>Sort by</span>
          <select aria-label="Sort patients" className="input w-auto" value={view.sort} onChange={(e) => view.setSort(e.target.value)}>
            <option value="name">Name (A–Z)</option><option value="newest">Newest registered</option><option value="oldest">Oldest registered</option><option value="ageAsc">Age (youngest)</option><option value="ageDesc">Age (oldest)</option>
          </select>
        </label>
      </Toolbar>
      <CardList view={view} empty={{ icon: Users, title: 'No patients yet', message: 'Register the first patient to get started.', action: <Link to="/patients/new" className="btn btn-primary">Register patient</Link> }}
        render={(p) => {
          const admitted = L.activeAdmissionByPatient.has(p.patient_id);
          return (
            <RecordCard key={p.patient_id} to={`/patients/${p.patient_id}`} avatar={<Avatar name={fullName(p)} seed={p.patient_id} />}
              eyebrow={idLabel('patients', p.patient_id)} title={fullName(p)} subtitle={`${calcAge(p.date_of_birth)} yrs · ${p.gender}`}
              badges={admitted && <Badge tone="violet">Admitted</Badge>}
              meta={[{ icon: Phone, value: p.phone }, p.email && { icon: Mail, value: p.email }, { icon: MapPin, value: p.city }]}
              footer={<span className="text-xs text-muted">Registered {fmtDate(p.registered_at)}</span>}
              actions={[
                { label: 'Book appointment', icon: CalendarPlus, to: `/appointments?action=book&patient=${p.patient_id}` },
                { label: 'View profile', icon: Eye, to: `/patients/${p.patient_id}` },
                { label: 'Edit patient', icon: Pencil, to: `/patients/${p.patient_id}/edit` },
                { label: 'Delete patient', icon: Trash2, tone: 'danger', onClick: () => remove(p) },
              ]} />
          );
        }} />
    </>
  );
}
