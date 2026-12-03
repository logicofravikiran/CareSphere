import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { Users, Stethoscope, Building2, CalendarClock, BedDouble, Wallet, DoorOpen, Gauge, ArrowRight, Receipt, Activity, CalendarCheck, UserPlus, Hospital } from 'lucide-react';
import PageHeader from '../../components/common/PageHeader';
import StatCard from '../../components/common/StatCard';
import { Section } from '../../components/common/Layout';
import { StatusBadge, Badge } from '../../components/common/Badges';
import Avatar from '../../components/common/Avatar';
import { ChartCard, Bars, Donut } from '../../components/charts/Charts';
import { useData } from '../../context/DataContext';
import { computeDashboard } from '../../utils/dashboard';
import { money, moneyCompact, fmtTime, fmtDate, fmtShortDate, fmtRelative, fullName, idLabel, number } from '../../utils/format';

const EVENT_ICON = { registration: UserPlus, admission: Hospital, transfer: Hospital, discharge: Hospital, bill: Receipt, payment: Wallet, record: Activity, prescription: Activity };

function Widget({ title, to, linkLabel = 'View all', children, empty, isEmpty, subtitle }) {
  return (
    <Section title={title} subtitle={subtitle} flush action={to && <Link to={to} className="link inline-flex items-center gap-1 text-xs">{linkLabel}<ArrowRight className="h-3 w-3" aria-hidden="true" /></Link>}>
      {isEmpty ? <p className="px-4 py-8 text-center text-sm text-muted">{empty}</p> : <ul className="divide-y divide-line">{children}</ul>}
    </Section>
  );
}
const Row = ({ to, left, title, sub, right }) => (
  <li>
    <Link to={to} className="flex items-center gap-3 px-4 py-2.5 hover:bg-elevated">
      {left}
      <span className="min-w-0 flex-1"><span className="block truncate text-sm font-medium text-ink">{title}</span><span className="block truncate text-xs text-muted">{sub}</span></span>
      {right && <span className="shrink-0 text-right text-xs">{right}</span>}
    </Link>
  </li>
);

export default function DashboardPage() {
  const { L } = useData();
  const d = useMemo(() => computeDashboard(L), [L]);
  const k = d.kpis;
  const hour = new Date().getHours();
  const greet = hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening';
  const trendTotal = d.appointmentTrend.reduce((s, x) => s + x.Completed + x.Scheduled + x['Cancelled / no-show'], 0);
  const revTotal = d.revenueTrend.reduce((s, x) => s + x.Billed + x.Collected, 0);
  const occData = [{ name: 'Occupied', value: k.occupiedRooms }, { name: 'Available', value: k.availableRooms }, { name: 'Maintenance', value: k.maintenanceRooms }].filter((x) => x.value > 0);

  return (
    <>
      <PageHeader title={`${greet}`} subtitle={`${new Date().toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })} · Hospital overview, calculated live from your data.`} />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard icon={Users} label="Total patients" value={number(k.patients)} hint={k.patientsToday ? `${k.patientsToday} registered today` : 'Registered patients'} to="/patients" />
        <StatCard icon={Stethoscope} label="Total doctors" value={number(k.doctors)} hint={`${k.activeDoctors} active`} tone="info" to="/doctors" />
        <StatCard icon={Building2} label="Departments" value={number(k.departments)} hint={`${k.activeDepartments} active`} tone="violet" to="/departments" />
        <StatCard icon={CalendarClock} label="Today's appointments" value={number(k.todaysAppointments)} hint={`${k.todaysScheduled} still scheduled`} tone="warning" to="/appointments?when=today" />
        <StatCard icon={BedDouble} label="Active admissions" value={number(k.activeAdmissions)} hint="Currently admitted" tone="danger" to="/admissions?status=ADMITTED" />
        <StatCard icon={Wallet} label="Payments collected" value={moneyCompact(k.revenue)} hint={`${money(k.outstanding)} outstanding`} tone="success" to="/payments" />
        <StatCard icon={DoorOpen} label="Available rooms" value={number(k.availableRooms)} hint={`of ${k.totalRooms} rooms · ${k.maintenanceRooms} in maintenance`} tone="info" to="/rooms" />
        <StatCard icon={Gauge} label="Occupancy rate" value={`${k.occupancyRate}%`} hint={`${k.occupiedRooms} of ${k.totalRooms - k.maintenanceRooms} in-service rooms`} tone="violet" to="/rooms" />
      </div>

      <div className="mt-6 grid gap-4 lg:grid-cols-3">
        <ChartCard className="lg:col-span-2" title="Appointment trends" subtitle="Last 14 days and next 7 days" empty={trendTotal === 0} summary="Stacked bar chart of appointments per day by status">
          <Bars data={d.appointmentTrend} xKey="label" series={['Completed', 'Scheduled', 'Cancelled / no-show']} stacked interval={1} />
        </ChartCard>
        <ChartCard title="Appointment status" subtitle="All appointments" empty={d.statusDistribution.length === 0} summary="Donut chart of appointments by status">
          <Donut data={d.statusDistribution.map((s) => ({ name: s.name, value: s.value }))} center={d.statusDistribution.reduce((s, x) => s + x.value, 0)} centerLabel="appointments" />
        </ChartCard>
        <ChartCard className="lg:col-span-2" title="Revenue trends" subtitle="Billed vs collected, last 6 months" empty={revTotal === 0} summary="Bar chart of billed and collected amounts per month" emptyText="No bills or payments in the last 6 months.">
          <Bars data={d.revenueTrend} xKey="month" series={['Billed', 'Collected']} fmt={money} yFmt={moneyCompact} interval={0} />
        </ChartCard>
        <ChartCard title="Room occupancy" subtitle={`${k.occupancyRate}% of in-service rooms occupied`} empty={db0(L)} summary="Donut chart of rooms by status">
          <Donut data={occData} center={`${k.occupancyRate}%`} centerLabel="occupied" />
        </ChartCard>
      </div>

      <div className="mt-6 grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        <Widget title="Today's appointments" to="/appointments?when=today" isEmpty={d.todaysAppts.length === 0} empty="No appointments today.">
          {d.todaysAppts.slice(0, 6).map((a) => (
            <Row key={a.appointment_id} to={`/appointments?open=${a.appointment_id}`} left={<span className="w-14 shrink-0 text-xs font-semibold text-brand-text">{fmtTime(a.appointment_at)}</span>}
              title={L.patientName(a.patient_id)} sub={`${L.doctorName(a.doctor_id)} · ${a.reason}`} right={<StatusBadge kind="appointment" value={a.status} />} />
          ))}
        </Widget>
        <Widget title="Upcoming appointments" to="/appointments?when=upcoming" isEmpty={d.upcoming.length === 0} empty="Nothing scheduled after today.">
          {d.upcoming.map((a) => (
            <Row key={a.appointment_id} to={`/appointments?open=${a.appointment_id}`} left={<span className="w-14 shrink-0 text-xs font-semibold text-muted">{fmtShortDate(a.appointment_at)}</span>}
              title={L.patientName(a.patient_id)} sub={`${fmtTime(a.appointment_at)} · ${L.doctorName(a.doctor_id)}`} right={<span className="text-muted">{fmtRelative(a.appointment_at)}</span>} />
          ))}
        </Widget>
        <Widget title="Recent registrations" to="/patients?sort=newest" isEmpty={d.recentPatients.length === 0} empty="No patients yet.">
          {d.recentPatients.map((p) => (
            <Row key={p.patient_id} to={`/patients/${p.patient_id}`} left={<Avatar name={fullName(p)} seed={p.patient_id} size="sm" />} title={fullName(p)} sub={`${idLabel('patients', p.patient_id)} · ${p.city}`} right={<span className="text-muted">{fmtDate(p.registered_at)}</span>} />
          ))}
        </Widget>
        <Widget title="Current admissions" to="/admissions?status=ADMITTED" isEmpty={d.currentAdmissions.length === 0} empty="No patients are currently admitted.">
          {d.currentAdmissions.slice(0, 6).map((a) => (
            <Row key={a.admission_id} to={`/admissions/${a.admission_id}`} left={<Avatar name={L.patientName(a.patient_id)} seed={a.patient_id} size="sm" />} title={L.patientName(a.patient_id)} sub={`${L.roomLabel(a.room_id)} · ${a.admission_reason}`} right={<span className="text-muted">Since {fmtShortDate(a.admitted_at)}</span>} />
          ))}
        </Widget>
        <Widget title="Available rooms" to="/rooms?status=AVAILABLE" subtitle={`${d.availableRooms.length} ready for admission`} isEmpty={d.availableRooms.length === 0} empty="No rooms are available right now.">
          {d.availableRooms.slice(0, 6).map(({ room, department }) => (
            <Row key={room.room_id} to="/rooms?status=AVAILABLE" left={<span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-xs font-bold ring-1 ring-inset tone-success">{room.room_number}</span>} title={room.room_type} sub={`${department?.department_name || '—'} · Floor ${room.floor_no}`} right={<span className="font-medium text-ink">{money(room.daily_rate)}<span className="text-muted">/day</span></span>} />
          ))}
        </Widget>
        <Widget title="Pending bills" to="/billing?status=OPEN" subtitle={d.pendingBills.length ? `${money(d.pendingTotal)} awaiting payment` : undefined} isEmpty={d.pendingBills.length === 0} empty="No pending bills.">
          {d.pendingBills.slice(0, 5).map((i) => (
            <Row key={i.bill.bill_id} to={`/billing/${i.bill.bill_id}`} left={<StatusBadge kind="bill" value={i.status} />} title={`${idLabel('bills', i.bill.bill_id)} · ${L.patientName(i.bill.patient_id)}`} sub={`Due ${fmtDate(i.bill.due_at)}`} right={<span className="font-medium text-ink">{money(i.outstanding)}</span>} />
          ))}
        </Widget>
        <Widget title="Overdue bills" to="/billing?overdue=1" subtitle={d.overdueBills.length ? `${money(d.overdueTotal)} past due` : undefined} isEmpty={d.overdueBills.length === 0} empty="No overdue bills. 🎉">
          {d.overdueBills.slice(0, 5).map((i) => (
            <Row key={i.bill.bill_id} to={`/billing/${i.bill.bill_id}`} left={<Badge tone="danger">Overdue</Badge>} title={`${idLabel('bills', i.bill.bill_id)} · ${L.patientName(i.bill.patient_id)}`} sub={`Was due ${fmtDate(i.bill.due_at)}`} right={<span className="font-medium text-ink">{money(i.outstanding)}</span>} />
          ))}
        </Widget>
        <Widget title="Recent activity" subtitle="Generated from stored records" isEmpty={d.activity.length === 0} empty="No activity yet.">
          {d.activity.slice(0, 7).map((e) => { const Icon = EVENT_ICON[e.type] || CalendarCheck; return (
            <Row key={e.id} to={e.to} left={<span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-elevated text-muted"><Icon className="h-4 w-4" aria-hidden="true" /></span>} title={e.title} sub={`${L.patientName(e.patientId)} · ${e.detail}`} right={<span className="text-muted">{fmtShortDate(e.at)}</span>} />
          ); })}
        </Widget>
      </div>
    </>
  );
}
const db0 = (L) => L.db.rooms.length === 0;
