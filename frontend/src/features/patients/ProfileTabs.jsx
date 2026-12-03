import { Link } from 'react-router-dom';
import { CalendarDays, ClipboardList, Pill, BedDouble, Receipt, Wallet, History, Activity } from 'lucide-react';
import { Section, DetailGrid, KV } from '../../components/common/Layout';
import { StatusBadge, Badge } from '../../components/common/Badges';
import { EmptyState } from '../../components/common/States';
import StatCard from '../../components/common/StatCard';
import Timeline from '../../components/common/Timeline';
import { buildEvents } from '../../utils/timeline';
import { followUpState } from '../../utils/dashboard';
import { calcAge, fmtDate, fmtDateTime, fmtTime, idLabel, money, fullName } from '../../utils/format';

const Row = ({ to, title, sub, right, children }) => (
  <li className="px-4 py-3">
    <div className="flex items-start justify-between gap-3">
      <div className="min-w-0">{to ? <Link to={to} className="text-sm font-semibold text-ink hover:underline">{title}</Link> : <p className="text-sm font-semibold text-ink">{title}</p>}<p className="mt-0.5 text-xs text-muted">{sub}</p></div>
      <div className="shrink-0">{right}</div>
    </div>
    {children}
  </li>
);
const Empty = ({ icon, title, message, action }) => <EmptyState icon={icon} title={title} message={message} action={action} />;

export function OverviewTab({ L, patient, setTab }) {
  const pid = patient.patient_id;
  const fin = L.patientFinance(pid);
  const appts = L.apptsOf(pid);
  const records = L.recordsOf(pid);
  const rxs = L.rxOf(pid);
  const active = L.activeAdmissionByPatient.get(pid);
  const unpaid = fin.infos.filter((i) => i.outstanding > 0).slice(0, 3);
  const events = buildEvents(L, { patientId: pid, limit: 5 });
  const more = (tab, label) => <button type="button" onClick={() => setTab(tab)} className="link text-xs">{label}</button>;
  return (
    <div className="space-y-5">
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard icon={CalendarDays} label="Appointments" value={appts.length} hint={`${appts.filter((a) => a.status === 'Scheduled').length} upcoming`} tone="info" />
        <StatCard icon={ClipboardList} label="Medical records" value={records.length} hint={`${rxs.length} prescriptions`} />
        <StatCard icon={BedDouble} label="Admissions" value={L.admissionsOf(pid).length} hint={active ? `Admitted · ${L.roomLabel(active.room_id)}` : 'Not currently admitted'} tone="violet" />
        <StatCard icon={Wallet} label="Outstanding" value={money(fin.outstanding)} hint={`${money(fin.paid)} paid of ${money(fin.billed)}`} tone={fin.outstanding > 0 ? 'warning' : 'success'} />
      </div>
      <div className="grid gap-5 lg:grid-cols-3">
        <Section title="Patient information" className="lg:col-span-1">
          <DetailGrid cols={1} items={[
            { label: 'Date of birth', value: `${fmtDate(patient.date_of_birth)} (${calcAge(patient.date_of_birth)} years)` },
            { label: 'Gender', value: patient.gender }, { label: 'Phone', value: patient.phone }, { label: 'Email', value: patient.email || '—' },
            { label: 'City', value: patient.city }, { label: 'Emergency contact', value: patient.emergency_contact }, { label: 'Registered', value: fmtDate(patient.registered_at) },
          ]} />
        </Section>
        <div className="space-y-5 lg:col-span-2">
          {active && (() => { const c = L.admissionCtx(active); return (
            <Section title="Active admission" action={<Link className="link text-xs" to={`/admissions/${active.admission_id}`}>Open</Link>}>
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div><p className="font-semibold">{L.roomLabel(active.room_id)} · {c.room?.room_type}</p><p className="text-sm text-muted">{active.admission_reason}</p><p className="mt-1 text-xs text-muted">Since {fmtDateTime(active.admitted_at)} · {c.days} day{c.days > 1 ? 's' : ''} · {c.doctor ? L.doctorName(c.doctor.doctor_id) : ''}</p></div>
                <StatusBadge kind="admission" value={active.admission_status} />
              </div>
            </Section>
          ); })()}
          <Section title="Recent appointments" flush action={more('appointments', 'View all')}>
            {appts.length === 0 ? <p className="p-4 text-sm text-muted">No appointments yet.</p> : (
              <ul className="divide-y divide-line">{appts.slice(0, 3).map((a) => <Row key={a.appointment_id} to={`/appointments?open=${a.appointment_id}`} title={fmtDateTime(a.appointment_at)} sub={`${L.doctorName(a.doctor_id)} · ${a.reason}`} right={<StatusBadge kind="appointment" value={a.status} />} />)}</ul>
            )}
          </Section>
          <div className="grid gap-5 md:grid-cols-2">
            <Section title="Recent medical records" flush action={more('records', 'View all')}>
              {records.length === 0 ? <p className="p-4 text-sm text-muted">No records yet.</p> : <ul className="divide-y divide-line">{records.slice(0, 3).map((r) => <Row key={r.record_id} to={`/medical-records/${r.record_id}`} title={r.diagnosis} sub={fmtDate(r.recorded_at)} />)}</ul>}
            </Section>
            <Section title="Recent prescriptions" flush action={more('prescriptions', 'View all')}>
              {rxs.length === 0 ? <p className="p-4 text-sm text-muted">No prescriptions yet.</p> : <ul className="divide-y divide-line">{rxs.slice(0, 3).map((x) => <Row key={x.prescription_id} to={`/prescriptions/${x.prescription_id}`} title={idLabel('prescriptions', x.prescription_id)} sub={`${(L.itemsByRx.get(x.prescription_id) || []).length} medicines · ${fmtDate(x.prescribed_at)}`} />)}</ul>}
            </Section>
          </div>
          <Section title="Outstanding bills" flush action={more('billing', 'View all')}>
            {unpaid.length === 0 ? <p className="p-4 text-sm text-muted">No outstanding bills.</p> : <ul className="divide-y divide-line">{unpaid.map((i) => <Row key={i.bill.bill_id} to={`/billing/${i.bill.bill_id}`} title={idLabel('bills', i.bill.bill_id)} sub={`Due ${fmtDate(i.bill.due_at)}`} right={<span className="flex items-center gap-2"><span className="text-sm font-semibold">{money(i.outstanding)}</span>{i.overdue && <Badge tone="danger">Overdue</Badge>}</span>} />)}</ul>}
          </Section>
          <Section title="Latest journey events" action={more('timeline', 'Full timeline')}>
            {events.length ? <Timeline events={events} /> : <p className="text-sm text-muted">No activity yet.</p>}
          </Section>
        </div>
      </div>
    </div>
  );
}

export function AppointmentsTab({ L, patient }) {
  const list = L.apptsOf(patient.patient_id);
  if (!list.length) return <Empty icon={CalendarDays} title="No appointments" message="This patient has no appointments yet." action={<Link className="btn btn-primary" to={`/appointments?action=book&patient=${patient.patient_id}`}>Book appointment</Link>} />;
  return (
    <Section flush title={`Appointment history (${list.length})`} action={<Link className="btn btn-secondary btn-sm" to={`/appointments?action=book&patient=${patient.patient_id}`}>Book</Link>}>
      <ul className="divide-y divide-line">{list.map((a) => (
        <Row key={a.appointment_id} to={`/appointments?open=${a.appointment_id}`} title={`${fmtDate(a.appointment_at)} · ${fmtTime(a.appointment_at)}`} sub={`${L.doctorName(a.doctor_id)} · ${a.reason}`} right={<StatusBadge kind="appointment" value={a.status} />} />
      ))}</ul>
    </Section>
  );
}

export function RecordsTab({ L, patient }) {
  const list = L.recordsOf(patient.patient_id);
  if (!list.length) return <Empty icon={ClipboardList} title="No medical records" message="Records are created from completed appointments." />;
  return (
    <div className="space-y-4">{list.map((r) => { const c = L.recordCtx(r); const fu = followUpState(L, r); return (
      <Section key={r.record_id} title={r.diagnosis} subtitle={`${fmtDate(r.recorded_at)} · ${c.doctor ? L.doctorName(c.doctor.doctor_id) : ''} · ${idLabel('appointments', r.appointment_id)}`}
        action={<Link to={`/medical-records/${r.record_id}`} className="link text-xs">Open</Link>}>
        <DetailGrid items={[{ label: 'Symptoms', value: r.symptoms }, { label: 'Treatment notes', value: r.treatment_notes || '—' }, { label: 'Follow-up date', value: r.follow_up_date ? <span className="inline-flex items-center gap-2">{fmtDate(r.follow_up_date)}{fu !== 'none' && <StatusBadge kind="followup" value={fu} />}</span> : '—' }]} />
      </Section>
    ); })}</div>
  );
}

export function PrescriptionsTab({ L, patient }) {
  const list = L.rxOf(patient.patient_id);
  if (!list.length) return <Empty icon={Pill} title="No prescriptions" message="Prescriptions are issued from medical records." />;
  return (
    <div className="space-y-4">{list.map((x) => { const items = L.itemsByRx.get(x.prescription_id) || []; return (
      <Section key={x.prescription_id} title={`${idLabel('prescriptions', x.prescription_id)} · ${fmtDate(x.prescribed_at)}`} subtitle={`Valid until ${fmtDate(x.valid_until)}`} flush action={<Link to={`/prescriptions/${x.prescription_id}`} className="link text-xs">Details & print</Link>}>
        <div className="overflow-x-auto"><table className="w-full min-w-[480px] text-left text-sm"><thead className="text-xs text-muted"><tr><th className="px-4 py-2 font-medium">Medicine</th><th className="px-2 py-2 font-medium">Dosage</th><th className="px-2 py-2 font-medium">Frequency</th><th className="px-2 py-2 font-medium">Days</th><th className="px-4 py-2 text-right font-medium">Qty</th></tr></thead>
          <tbody className="divide-y divide-line">{items.map((i) => <tr key={i.item_no}><td className="px-4 py-2 font-medium">{i.medicine_name}</td><td className="px-2 py-2">{i.dosage}</td><td className="px-2 py-2">{i.frequency}</td><td className="px-2 py-2">{i.duration_days}</td><td className="px-4 py-2 text-right">{i.quantity}</td></tr>)}</tbody></table></div>
      </Section>
    ); })}</div>
  );
}

export function AdmissionsTab({ L, patient }) {
  const list = L.admissionsOf(patient.patient_id);
  if (!list.length) return <Empty icon={BedDouble} title="No admissions" message="This patient has never been admitted." action={<Link className="btn btn-primary" to={`/admissions/new?patient=${patient.patient_id}`}>Admit patient</Link>} />;
  return (
    <Section flush title={`Admissions (${list.length})`}>
      <ul className="divide-y divide-line">{list.map((a) => (
        <Row key={a.admission_id} to={`/admissions/${a.admission_id}`} title={`${L.roomLabel(a.room_id)} · ${a.admission_reason}`} sub={`${fmtDateTime(a.admitted_at)} → ${a.discharged_at ? fmtDateTime(a.discharged_at) : 'present'} · ${L.doctorName(a.admitting_doctor_id)}`} right={<StatusBadge kind="admission" value={a.admission_status} />} />
      ))}</ul>
    </Section>
  );
}

export function BillingTab({ L, patient }) {
  const fin = L.patientFinance(patient.patient_id);
  if (!fin.infos.length) return <Empty icon={Receipt} title="No bills" message="No bills have been issued for this patient." action={<Link className="btn btn-primary" to={`/billing/new?patient=${patient.patient_id}`}>Create bill</Link>} />;
  return (
    <div className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard icon={Receipt} label="Total billed" value={money(fin.billed)} tone="info" />
        <StatCard icon={Wallet} label="Amount paid" value={money(fin.paid)} tone="success" />
        <StatCard icon={Wallet} label="Outstanding" value={money(fin.outstanding)} tone={fin.outstanding ? 'warning' : 'success'} hint={fin.overdueCount ? `${fin.overdueCount} overdue` : undefined} />
      </div>
      <Section flush title="Bills" action={<Link className="btn btn-secondary btn-sm" to={`/billing/new?patient=${patient.patient_id}`}>New bill</Link>}>
        <ul className="divide-y divide-line">{L.billsOf(patient.patient_id).map((b) => { const i = L.billInfo(b); return (
          <Row key={b.bill_id} to={`/billing/${b.bill_id}`} title={`${idLabel('bills', b.bill_id)} · ${money(i.total)}`} sub={`Issued ${fmtDate(b.issued_at)} · due ${fmtDate(b.due_at)} · paid ${money(i.paid)} · balance ${money(i.outstanding)}`}
            right={<span className="flex flex-col items-end gap-1"><StatusBadge kind="bill" value={i.status} />{i.overdue && <Badge tone="danger">Overdue</Badge>}</span>} />
        ); })}</ul>
      </Section>
    </div>
  );
}

export function PaymentsTab({ L, patient }) {
  const list = L.paymentsOf(patient.patient_id);
  if (!list.length) return <Empty icon={Wallet} title="No payments" message="No payments have been recorded for this patient." />;
  return (
    <Section flush title={`Payment history (${list.length})`}>
      <ul className="divide-y divide-line">{list.map((p) => <Row key={p.payment_id} to={`/payments?open=${p.payment_id}`} title={`${money(p.amount)} · ${p.payment_method}`} sub={`${fmtDateTime(p.paid_at)} · ${idLabel('bills', p.bill_id)} · ${idLabel('payments', p.payment_id)}`} />)}</ul>
    </Section>
  );
}

export function TimelineTab({ L, patient }) {
  const events = buildEvents(L, { patientId: patient.patient_id });
  return (
    <Section title="Patient journey" subtitle={`${events.length} events from registration to today, generated from stored records`}>
      {events.length ? <Timeline events={events} /> : <Empty icon={History} title="No events" />}
    </Section>
  );
}

export const TAB_META = [
  { id: 'overview', label: 'Overview', icon: Activity }, { id: 'appointments', label: 'Appointments', icon: CalendarDays }, { id: 'records', label: 'Medical Records', icon: ClipboardList },
  { id: 'prescriptions', label: 'Prescriptions', icon: Pill }, { id: 'admissions', label: 'Admissions', icon: BedDouble }, { id: 'billing', label: 'Billing', icon: Receipt },
  { id: 'payments', label: 'Payments', icon: Wallet }, { id: 'timeline', label: 'Timeline', icon: History },
];
