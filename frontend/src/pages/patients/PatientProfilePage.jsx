import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { Phone, Mail, MapPin, CalendarDays, ShieldAlert, Pencil, CalendarPlus, BedDouble, Receipt, Cake } from 'lucide-react';
import Avatar from '../../components/common/Avatar';
import { Badge } from '../../components/common/Badges';
import { Tabs } from '../../components/common/Controls';
import { NotFoundCard } from '../../components/common/Layout';
import { useData } from '../../context/DataContext';
import { useCrumb } from '../../context/BreadcrumbContext';
import { OverviewTab, AppointmentsTab, RecordsTab, PrescriptionsTab, AdmissionsTab, BillingTab, PaymentsTab, TimelineTab, TAB_META } from '../../features/patients/ProfileTabs';
import { calcAge, fmtDate, fullName, idLabel } from '../../utils/format';

export default function PatientProfilePage() {
  const { id } = useParams();
  const { L } = useData();
  const [params, setParams] = useSearchParams();
  const patient = L.patient.get(Number(id));
  useCrumb(patient ? fullName(patient) : null);
  if (!patient) return <NotFoundCard what="Patient" backTo="/patients" backLabel="Back to patients" />;

  const pid = patient.patient_id;
  const tab = TAB_META.some((t) => t.id === params.get('tab')) ? params.get('tab') : 'overview';
  const setTab = (t) => setParams(t === 'overview' ? {} : { tab: t }, { replace: true });
  const active = L.activeAdmissionByPatient.get(pid);
  const counts = { appointments: L.apptsOf(pid).length, records: L.recordsOf(pid).length, prescriptions: L.rxOf(pid).length, admissions: L.admissionsOf(pid).length, billing: L.billsOf(pid).length, payments: L.paymentsOf(pid).length };
  const props = { L, patient };

  return (
    <>
      <section className="card mb-6 overflow-hidden" aria-label="Patient profile">
        <div className="h-20 bg-gradient-to-r from-brand/90 to-brand/50 dark:from-brand/40 dark:to-brand/10" aria-hidden="true" />
        <div className="px-5 pb-5">
          <div className="-mt-10 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <div className="flex items-end gap-4">
              <Avatar name={fullName(patient)} seed={pid} size="xl" className="ring-4 ring-surface" />
              <div className="pb-1">
                <div className="flex flex-wrap items-center gap-2"><h1 className="text-2xl">{fullName(patient)}</h1>{active && <Badge tone="violet" icon={BedDouble}>Admitted · {L.roomLabel(active.room_id)}</Badge>}</div>
                <p className="text-sm text-muted">{idLabel('patients', pid)} · {calcAge(patient.date_of_birth)} years · {patient.gender}</p>
              </div>
            </div>
            <div className="flex flex-wrap gap-2">
              <Link className="btn btn-secondary" to={`/patients/${pid}/edit`}><Pencil className="h-4 w-4" aria-hidden="true" />Edit</Link>
              <Link className="btn btn-secondary" to={`/appointments?action=book&patient=${pid}`}><CalendarPlus className="h-4 w-4" aria-hidden="true" />Book</Link>
              {!active && <Link className="btn btn-secondary" to={`/admissions/new?patient=${pid}`}><BedDouble className="h-4 w-4" aria-hidden="true" />Admit</Link>}
              <Link className="btn btn-primary" to={`/billing/new?patient=${pid}`}><Receipt className="h-4 w-4" aria-hidden="true" />New bill</Link>
            </div>
          </div>
          <ul className="mt-5 grid gap-x-6 gap-y-2.5 text-sm sm:grid-cols-2 lg:grid-cols-3">
            <li className="flex items-center gap-2 text-muted"><Phone className="h-4 w-4 shrink-0" aria-hidden="true" /><span className="sr-only">Phone: </span><span className="text-ink">{patient.phone}</span></li>
            <li className="flex min-w-0 items-center gap-2 text-muted"><Mail className="h-4 w-4 shrink-0" aria-hidden="true" /><span className="sr-only">Email: </span><span className="truncate text-ink">{patient.email || '—'}</span></li>
            <li className="flex items-center gap-2 text-muted"><MapPin className="h-4 w-4 shrink-0" aria-hidden="true" /><span className="sr-only">City: </span><span className="text-ink">{patient.city}</span></li>
            <li className="flex items-center gap-2 text-muted"><Cake className="h-4 w-4 shrink-0" aria-hidden="true" /><span className="sr-only">Date of birth: </span><span className="text-ink">{fmtDate(patient.date_of_birth)}</span></li>
            <li className="flex items-center gap-2 text-muted"><CalendarDays className="h-4 w-4 shrink-0" aria-hidden="true" /><span>Registered </span><span className="text-ink">{fmtDate(patient.registered_at)}</span></li>
            <li className="flex min-w-0 items-center gap-2 text-muted"><ShieldAlert className="h-4 w-4 shrink-0" aria-hidden="true" /><span>Emergency </span><span className="truncate text-ink">{patient.emergency_contact}</span></li>
          </ul>
        </div>
      </section>

      <Tabs tabs={TAB_META.map((t) => ({ ...t, count: counts[t.id] }))} active={tab} onChange={setTab} label="Patient record sections" />
      <div role="tabpanel" id={`panel-${tab}`} aria-labelledby={`tab-${tab}`} className="mt-5">
        {tab === 'overview' && <OverviewTab {...props} setTab={setTab} />}
        {tab === 'appointments' && <AppointmentsTab {...props} />}
        {tab === 'records' && <RecordsTab {...props} />}
        {tab === 'prescriptions' && <PrescriptionsTab {...props} />}
        {tab === 'admissions' && <AdmissionsTab {...props} />}
        {tab === 'billing' && <BillingTab {...props} />}
        {tab === 'payments' && <PaymentsTab {...props} />}
        {tab === 'timeline' && <TimelineTab {...props} />}
      </div>
    </>
  );
}
