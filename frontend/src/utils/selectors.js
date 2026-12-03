// Relationship index + derived values. Every screen reads from this "lookup" so that all modules
// agree on how patients, appointments, rooms and money relate to each other.
import { APPT_STATUS, ADMISSION_STATUS, BILL_STATUS, ROOM_STATUS, ROOM_DISPLAY } from './constants';
import { fullName, doctorName, round2, parseDate, todayStr } from './format';

const mapBy = (arr, key) => new Map(arr.map((x) => [x[key], x]));
const group = (arr, key) => {
  const m = new Map();
  arr.forEach((x) => { const k = x[key]; if (!m.has(k)) m.set(k, []); m.get(k).push(x); });
  return m;
};
const byDateDesc = (field) => (a, b) => String(b[field]).localeCompare(String(a[field]));

/* ----------------------------- billing maths ----------------------------- */
/** Bill status is DERIVED from payments; the stored value is never blindly trusted (except VOID). */
export function deriveBillStatus(bill, paid) {
  if (bill.bill_status === BILL_STATUS.VOID) return BILL_STATUS.VOID;
  const total = round2(bill.total_amount);
  if (total > 0 && round2(paid) >= total) return BILL_STATUS.PAID;
  if (paid > 0) return BILL_STATUS.PART_PAID;
  return BILL_STATUS.OPEN;
}

export function summarizeBill(bill, payments = []) {
  const paid = round2(payments.reduce((s, p) => s + Number(p.amount || 0), 0));
  const total = round2(bill.total_amount);
  const status = deriveBillStatus(bill, paid);
  const outstanding = status === BILL_STATUS.VOID ? 0 : Math.max(0, round2(total - paid));
  const overdue = (status === BILL_STATUS.OPEN || status === BILL_STATUS.PART_PAID)
    && outstanding > 0 && !!bill.due_at && String(bill.due_at).slice(0, 10) < todayStr();
  return { bill, payments, total, paid, outstanding, status, overdue, mismatch: status !== bill.bill_status };
}

/** Whole days of stay (minimum 1) used for room-charge estimates. */
export function stayDays(admission, now = new Date()) {
  const start = parseDate(admission.admitted_at);
  const end = parseDate(admission.discharged_at) || now;
  if (!start) return 1;
  return Math.max(1, Math.ceil((end - start) / 86400000));
}

/* ----------------------------- lookup builder ----------------------------- */
export function buildLookup(db) {
  const L = {
    db,
    department: mapBy(db.departments, 'department_id'),
    doctor: mapBy(db.doctors, 'doctor_id'),
    patient: mapBy(db.patients, 'patient_id'),
    appointment: mapBy(db.appointments, 'appointment_id'),
    record: mapBy(db.medicalRecords, 'record_id'),
    prescription: mapBy(db.prescriptions, 'prescription_id'),
    room: mapBy(db.rooms, 'room_id'),
    admission: mapBy(db.admissions, 'admission_id'),
    bill: mapBy(db.bills, 'bill_id'),
    payment: mapBy(db.payments, 'payment_id'),
    recordByAppointment: mapBy(db.medicalRecords, 'appointment_id'),
    doctorsByDept: group(db.doctors, 'department_id'),
    roomsByDept: group(db.rooms, 'department_id'),
    childDepts: group(db.departments.filter((d) => d.parent_department_id != null), 'parent_department_id'),
    reportsByDoctor: group(db.doctors.filter((d) => d.reports_to_doctor_id != null), 'reports_to_doctor_id'),
    apptsByPatient: group(db.appointments, 'patient_id'),
    apptsByDoctor: group(db.appointments, 'doctor_id'),
    admissionsByPatient: group(db.admissions, 'patient_id'),
    admissionsByRoom: group(db.admissions, 'room_id'),
    admissionsByDoctor: group(db.admissions, 'admitting_doctor_id'),
    billsByPatient: group(db.bills, 'patient_id'),
    billsByAdmission: group(db.bills.filter((b) => b.admission_id != null), 'admission_id'),
    paymentsByBill: group(db.payments, 'bill_id'),
    recordsByPatient: new Map(),
    rxByRecord: group(db.prescriptions, 'record_id'),
    itemsByRx: new Map(),
  };

  // Prescription items, ordered by item_no
  group(db.prescriptionItems, 'prescription_id').forEach((items, k) => L.itemsByRx.set(k, [...items].sort((a, b) => a.item_no - b.item_no)));

  // Active admissions (ADMITTED) drive room occupancy; never stored on the room itself.
  L.activeAdmissions = db.admissions.filter((a) => a.admission_status === ADMISSION_STATUS.ADMITTED);
  L.activeAdmissionByRoom = new Map(L.activeAdmissions.map((a) => [a.room_id, a]));
  L.activeAdmissionByPatient = new Map(L.activeAdmissions.map((a) => [a.patient_id, a]));

  // Patient -> records (via appointment)
  db.medicalRecords.forEach((r) => {
    const appt = L.appointment.get(r.appointment_id);
    if (!appt) return;
    if (!L.recordsByPatient.has(appt.patient_id)) L.recordsByPatient.set(appt.patient_id, []);
    L.recordsByPatient.get(appt.patient_id).push(r);
  });

  /* ---- name helpers ---- */
  L.patientName = (id) => fullName(L.patient.get(id));
  L.doctorName = (id) => doctorName(L.doctor.get(id));
  L.deptName = (id) => L.department.get(id)?.department_name ?? '—';
  L.roomLabel = (id) => { const r = L.room.get(id); return r ? `Room ${r.room_number}` : '—'; };

  /* ---- billing ---- */
  const billCache = new Map();
  L.billInfo = (billOrId) => {
    const bill = typeof billOrId === 'object' ? billOrId : L.bill.get(billOrId);
    if (!bill) return null;
    if (!billCache.has(bill.bill_id)) billCache.set(bill.bill_id, summarizeBill(bill, L.paymentsByBill.get(bill.bill_id) || []));
    return billCache.get(bill.bill_id);
  };
  L.billCtx = (billOrId) => {
    const info = L.billInfo(billOrId); if (!info) return null;
    return { ...info, patient: L.patient.get(info.bill.patient_id), admission: info.bill.admission_id ? L.admission.get(info.bill.admission_id) : null };
  };
  L.patientFinance = (patientId) => {
    const infos = (L.billsByPatient.get(patientId) || []).map((b) => L.billInfo(b));
    const live = infos.filter((i) => i.status !== BILL_STATUS.VOID);
    return {
      infos,
      billed: round2(live.reduce((s, i) => s + i.total, 0)),
      paid: round2(live.reduce((s, i) => s + i.paid, 0)),
      outstanding: round2(live.reduce((s, i) => s + i.outstanding, 0)),
      overdueCount: live.filter((i) => i.overdue).length,
    };
  };

  /* ---- rooms ---- */
  L.roomInfo = (roomOrId) => {
    const room = typeof roomOrId === 'object' ? roomOrId : L.room.get(roomOrId);
    if (!room) return null;
    const admission = L.activeAdmissionByRoom.get(room.room_id) || null;
    let status = room.room_status === ROOM_STATUS.MAINTENANCE ? ROOM_DISPLAY.MAINTENANCE : ROOM_DISPLAY.AVAILABLE;
    if (admission) status = ROOM_DISPLAY.OCCUPIED; // an active admission always wins
    return { room, status, admission, patient: admission ? L.patient.get(admission.patient_id) : null, department: L.department.get(room.department_id) };
  };

  /* ---- context bundles ---- */
  L.apptCtx = (a) => ({ appointment: a, patient: L.patient.get(a.patient_id), doctor: L.doctor.get(a.doctor_id), record: L.recordByAppointment.get(a.appointment_id) || null });
  L.recordCtx = (r) => {
    const appointment = L.appointment.get(r.appointment_id);
    return { record: r, appointment, patient: appointment ? L.patient.get(appointment.patient_id) : null, doctor: appointment ? L.doctor.get(appointment.doctor_id) : null, prescriptions: L.rxByRecord.get(r.record_id) || [] };
  };
  L.rxCtx = (rx) => {
    const record = L.record.get(rx.record_id);
    const c = record ? L.recordCtx(record) : {};
    return { rx, record, appointment: c.appointment, patient: c.patient, doctor: c.doctor, items: L.itemsByRx.get(rx.prescription_id) || [] };
  };
  L.admissionCtx = (a) => {
    const siblings = L.admissionsByPatient.get(a.patient_id) || [];
    const previous = siblings.find((x) => x.admission_status === ADMISSION_STATUS.TRANSFERRED && x.discharged_at && x.discharged_at === a.admitted_at && x.admission_id !== a.admission_id) || null;
    const next = a.admission_status === ADMISSION_STATUS.TRANSFERRED ? siblings.find((x) => x.admitted_at === a.discharged_at && x.admission_id !== a.admission_id) || null : null;
    const room = L.room.get(a.room_id);
    const days = stayDays(a);
    return {
      admission: a, patient: L.patient.get(a.patient_id), room, doctor: L.doctor.get(a.admitting_doctor_id),
      department: room ? L.department.get(room.department_id) : null, previous, next, days,
      charges: round2(days * (room?.daily_rate || 0)), bills: L.billsByAdmission.get(a.admission_id) || [],
    };
  };
  L.paymentCtx = (p) => { const bill = L.bill.get(p.bill_id); return { payment: p, bill, patient: bill ? L.patient.get(bill.patient_id) : null }; };

  /* ---- convenience lists ---- */
  L.recordsOf = (patientId) => [...(L.recordsByPatient.get(patientId) || [])].sort(byDateDesc('recorded_at'));
  L.rxOf = (patientId) => L.recordsOf(patientId).flatMap((r) => L.rxByRecord.get(r.record_id) || []).sort(byDateDesc('prescribed_at'));
  L.paymentsOf = (patientId) => (L.billsByPatient.get(patientId) || []).flatMap((b) => L.paymentsByBill.get(b.bill_id) || []).sort(byDateDesc('paid_at'));
  L.apptsOf = (patientId) => [...(L.apptsByPatient.get(patientId) || [])].sort(byDateDesc('appointment_at'));
  L.admissionsOf = (patientId) => [...(L.admissionsByPatient.get(patientId) || [])].sort(byDateDesc('admitted_at'));
  L.billsOf = (patientId) => [...(L.billsByPatient.get(patientId) || [])].sort(byDateDesc('issued_at'));

  /** Appointments awaiting a medical record: Completed, no record yet. */
  L.completedWithoutRecord = () => db.appointments.filter((a) => a.status === APPT_STATUS.COMPLETED && !L.recordByAppointment.has(a.appointment_id));
  return L;
}

/** Descendant department ids (used to prevent circular parent relationships). */
export function departmentDescendants(departments, id) {
  const out = new Set();
  const walk = (pid) => departments.filter((d) => d.parent_department_id === pid).forEach((d) => { if (!out.has(d.department_id)) { out.add(d.department_id); walk(d.department_id); } });
  walk(id);
  return out;
}
/** Doctor ids that (directly or transitively) report to the given doctor. */
export function doctorDescendants(doctors, id) {
  const out = new Set();
  const walk = (pid) => doctors.filter((d) => d.reports_to_doctor_id === pid).forEach((d) => { if (!out.has(d.doctor_id)) { out.add(d.doctor_id); walk(d.doctor_id); } });
  walk(id);
  return out;
}
