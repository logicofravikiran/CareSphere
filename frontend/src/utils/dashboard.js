// Dashboard + alert computations. Everything is derived from the lookup — no hard-coded numbers.
import { APPT_STATUS, APPT_STATUSES, APPT_LABEL, ROOM_DISPLAY, ROOM_TYPES, BILL_STATUS } from './constants';
import { addDays, startOfDay, toDateStr, todayStr, round2, parseDate, fmtShortDate, toLocalISO } from './format';
import { buildEvents } from './timeline';

const monthKey = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
const monthLabel = (d) => d.toLocaleDateString('en-GB', { month: 'short', year: '2-digit' });

/** Follow-up state of a medical record relative to today. */
export function followUpState(L, record, now = new Date()) {
  if (!record.follow_up_date) return 'none';
  const today = toDateStr(now);
  const appt = L.appointment.get(record.appointment_id);
  const booked = appt && (L.apptsByPatient.get(appt.patient_id) || []).some((a) => a.status === APPT_STATUS.SCHEDULED && a.doctor_id === appt.doctor_id && a.appointment_at.slice(0, 10) >= today);
  if (booked) return 'booked';
  if (record.follow_up_date < today) return 'overdue';
  if (record.follow_up_date === today) return 'due';
  return 'upcoming';
}

export function computeAlerts(L, now = new Date()) {
  const overdueBills = L.db.bills.map((b) => L.billInfo(b)).filter((i) => i.overdue);
  const awaitingRecords = L.completedWithoutRecord();
  const followUpsOverdue = L.db.medicalRecords.filter((r) => followUpState(L, r, now) === 'overdue');
  const todayScheduled = L.db.appointments.filter((a) => a.status === APPT_STATUS.SCHEDULED && a.appointment_at.slice(0, 10) === toDateStr(now));
  const items = [];
  if (overdueBills.length) items.push({ key: 'overdue', tone: 'danger', title: `${overdueBills.length} overdue bill${overdueBills.length > 1 ? 's' : ''}`, detail: `${round2(overdueBills.reduce((s, i) => s + i.outstanding, 0))} outstanding past due date`, amount: round2(overdueBills.reduce((s, i) => s + i.outstanding, 0)), to: '/billing?overdue=1' });
  if (todayScheduled.length) items.push({ key: 'today', tone: 'info', title: `${todayScheduled.length} appointment${todayScheduled.length > 1 ? 's' : ''} scheduled today`, detail: 'View today\'s schedule', to: '/appointments?when=today' });
  if (awaitingRecords.length) items.push({ key: 'records', tone: 'warning', title: `${awaitingRecords.length} completed visit${awaitingRecords.length > 1 ? 's' : ''} without a medical record`, detail: 'Create the missing records', to: '/medical-records?awaiting=1' });
  if (followUpsOverdue.length) items.push({ key: 'followups', tone: 'warning', title: `${followUpsOverdue.length} overdue follow-up${followUpsOverdue.length > 1 ? 's' : ''}`, detail: 'No follow-up appointment is booked', to: '/medical-records?followup=overdue' });
  return items;
}

export function computeDashboard(L, now = new Date()) {
  const { db } = L;
  const today = toDateStr(now);
  const nowIso = toLocalISO(now);

  /* ---- rooms ---- */
  const roomInfos = db.rooms.map((r) => L.roomInfo(r));
  const occupied = roomInfos.filter((r) => r.status === ROOM_DISPLAY.OCCUPIED);
  const available = roomInfos.filter((r) => r.status === ROOM_DISPLAY.AVAILABLE);
  const maintenance = roomInfos.filter((r) => r.status === ROOM_DISPLAY.MAINTENANCE);
  const inService = db.rooms.length - maintenance.length;

  /* ---- money ---- */
  const billInfos = db.bills.map((b) => L.billInfo(b));
  const collected = round2(db.payments.reduce((s, p) => s + Number(p.amount), 0));
  const outstanding = round2(billInfos.reduce((s, i) => s + i.outstanding, 0));

  const todaysAppts = db.appointments.filter((a) => a.appointment_at.slice(0, 10) === today).sort((a, b) => a.appointment_at.localeCompare(b.appointment_at));
  const endToday = `${today}T23:59:59`;

  const kpis = {
    patients: db.patients.length,
    patientsToday: db.patients.filter((p) => p.registered_at.slice(0, 10) === today).length,
    doctors: db.doctors.length,
    activeDoctors: db.doctors.filter((d) => d.is_active).length,
    departments: db.departments.length,
    activeDepartments: db.departments.filter((d) => d.is_active).length,
    todaysAppointments: todaysAppts.length,
    todaysScheduled: todaysAppts.filter((a) => a.status === APPT_STATUS.SCHEDULED).length,
    activeAdmissions: L.activeAdmissions.length,
    revenue: collected,
    outstanding,
    availableRooms: available.length,
    totalRooms: db.rooms.length,
    maintenanceRooms: maintenance.length,
    occupiedRooms: occupied.length,
    occupancyRate: inService > 0 ? Math.round((occupied.length / inService) * 100) : 0,
  };

  /* ---- charts ---- */
  const appointmentTrend = [];
  for (let i = -13; i <= 7; i++) {
    const d = addDays(startOfDay(now), i);
    const key = toDateStr(d);
    const list = db.appointments.filter((a) => a.appointment_at.slice(0, 10) === key);
    appointmentTrend.push({
      date: key, label: fmtShortDate(d), isToday: i === 0,
      Completed: list.filter((a) => a.status === APPT_STATUS.COMPLETED).length,
      Scheduled: list.filter((a) => a.status === APPT_STATUS.SCHEDULED).length,
      'Cancelled / no-show': list.filter((a) => a.status === APPT_STATUS.CANCELLED || a.status === APPT_STATUS.NO_SHOW).length,
    });
  }

  const months = [];
  for (let i = 5; i >= 0; i--) months.push(new Date(now.getFullYear(), now.getMonth() - i, 1));
  const revenueTrend = months.map((m) => {
    const k = monthKey(m);
    return {
      month: monthLabel(m),
      Billed: round2(billInfos.filter((i) => i.status !== BILL_STATUS.VOID && monthKey(parseDate(i.bill.issued_at)) === k).reduce((s, i) => s + i.total, 0)),
      Collected: round2(db.payments.filter((p) => monthKey(parseDate(p.paid_at)) === k).reduce((s, p) => s + Number(p.amount), 0)),
    };
  });

  const statusDistribution = APPT_STATUSES.map((s) => ({ key: s, name: APPT_LABEL[s], value: db.appointments.filter((a) => a.status === s).length })).filter((x) => x.value > 0);

  const types = [...new Set([...ROOM_TYPES, ...db.rooms.map((r) => r.room_type)])];
  const roomOccupancy = types.map((t) => {
    const rs = roomInfos.filter((r) => r.room.room_type === t);
    return { type: t, Occupied: rs.filter((r) => r.status === ROOM_DISPLAY.OCCUPIED).length, Available: rs.filter((r) => r.status === ROOM_DISPLAY.AVAILABLE).length, Maintenance: rs.filter((r) => r.status === ROOM_DISPLAY.MAINTENANCE).length };
  }).filter((r) => r.Occupied + r.Available + r.Maintenance > 0);

  /* ---- widgets ---- */
  const upcoming = db.appointments.filter((a) => a.status === APPT_STATUS.SCHEDULED && a.appointment_at > endToday).sort((a, b) => a.appointment_at.localeCompare(b.appointment_at)).slice(0, 6);
  const recentPatients = [...db.patients].filter((p) => p.registered_at <= nowIso).sort((a, b) => b.registered_at.localeCompare(a.registered_at)).slice(0, 5);
  const currentAdmissions = [...L.activeAdmissions].sort((a, b) => b.admitted_at.localeCompare(a.admitted_at));
  const pendingBills = billInfos.filter((i) => (i.status === BILL_STATUS.OPEN || i.status === BILL_STATUS.PART_PAID) && !i.overdue).sort((a, b) => a.bill.due_at.localeCompare(b.bill.due_at));
  const overdueBills = billInfos.filter((i) => i.overdue).sort((a, b) => a.bill.due_at.localeCompare(b.bill.due_at));

  return {
    kpis, appointmentTrend, revenueTrend, statusDistribution, roomOccupancy,
    todaysAppts, upcoming, recentPatients, currentAdmissions, availableRooms: available, pendingBills, overdueBills,
    overdueTotal: round2(overdueBills.reduce((s, i) => s + i.outstanding, 0)),
    pendingTotal: round2(pendingBills.reduce((s, i) => s + i.outstanding, 0)),
    activity: buildEvents(L, { limit: 10, now }),
    today: todayStr(),
  };
}

/** Billing page analytics. */
export function computeBillingAnalytics(L) {
  const infos = L.db.bills.map((b) => L.billInfo(b));
  const live = infos.filter((i) => i.status !== BILL_STATUS.VOID);
  return {
    billed: round2(live.reduce((s, i) => s + i.total, 0)),
    collected: round2(live.reduce((s, i) => s + i.paid, 0)),
    outstanding: round2(live.reduce((s, i) => s + i.outstanding, 0)),
    overdueAmount: round2(live.filter((i) => i.overdue).reduce((s, i) => s + i.outstanding, 0)),
    overdueCount: live.filter((i) => i.overdue).length,
    byStatus: [BILL_STATUS.OPEN, BILL_STATUS.PART_PAID, BILL_STATUS.PAID, BILL_STATUS.VOID].map((s) => ({ key: s, name: s.replace('_', ' '), value: infos.filter((i) => i.status === s).length })).filter((x) => x.value > 0),
  };
}

/** Payment-method analytics. */
export function computePaymentAnalytics(L, payments = L.db.payments) {
  const methods = ['CASH', 'UPI', 'CARD', 'TRANSFER'];
  const total = round2(payments.reduce((s, p) => s + Number(p.amount), 0));
  return {
    total, count: payments.length,
    byMethod: methods.map((m) => {
      const list = payments.filter((p) => p.payment_method === m);
      return { method: m, name: m, count: list.length, amount: round2(list.reduce((s, p) => s + Number(p.amount), 0)) };
    }),
  };
}
