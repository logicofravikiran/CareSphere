import { describe, it, expect, beforeEach } from 'vitest';
import { localProvider } from '../src/services/local/localProvider';
import { domain } from '../src/services/domain';
import { snapshot, repos } from '../src/services/repositories';
import { buildLookup } from '../src/utils/selectors';
import { buildEvents } from '../src/utils/timeline';
import { globalSearch } from '../src/utils/search';
import { toDateStr, addDays, calcAge, todayStr, toLocalISO } from '../src/utils/format';
import { generateSeed } from '../src/data/seed/generateSeed';

let db, L;
const refresh = async () => { db = await snapshot(); L = buildLookup(db); };
const day = (n) => toDateStr(addDays(new Date(), n));
const fails = async (p, re) => {
  let err;
  try { await p; } catch (e) { err = e; }
  expect(err, 'expected the operation to be rejected').toBeTruthy();
  expect(`${err.message} ${JSON.stringify(err.errors || {})}`).toMatch(re);
  return err;
};
const freeRoom = () => db.rooms.find((r) => r.room_status === 'AVAILABLE' && !L.activeAdmissionByRoom.has(r.room_id));
const freePatient = (skip = 0) => db.patients.filter((p) => !L.activeAdmissionByPatient.has(p.patient_id) && L.apptsOf(p.patient_id).length >= 0)[skip];

beforeEach(async () => {
  localStorage.clear();
  localProvider._resetInit();
  await localProvider.init();
  await refresh();
});

describe('seed data integrity', () => {
  it('keeps every relationship valid', () => {
    db.appointments.forEach((a) => { expect(L.patient.has(a.patient_id)).toBe(true); expect(L.doctor.has(a.doctor_id)).toBe(true); });
    db.medicalRecords.forEach((r) => expect(L.appointment.get(r.appointment_id)?.status).toBe('Completed'));
    db.prescriptions.forEach((p) => { expect(L.record.has(p.record_id)).toBe(true); expect(L.itemsByRx.get(p.prescription_id).length).toBeGreaterThan(0); });
    db.prescriptionItems.forEach((i) => expect(L.prescription.has(i.prescription_id)).toBe(true));
    db.admissions.forEach((a) => { expect(L.patient.has(a.patient_id) && L.room.has(a.room_id) && L.doctor.has(a.admitting_doctor_id)).toBe(true); });
    db.bills.forEach((b) => { expect(L.patient.has(b.patient_id)).toBe(true); if (b.admission_id) expect(L.admission.get(b.admission_id).patient_id).toBe(b.patient_id); });
    db.payments.forEach((p) => expect(L.bill.has(p.bill_id)).toBe(true));
    db.rooms.forEach((r) => expect(L.department.has(r.department_id)).toBe(true));
    db.doctors.forEach((d) => expect(L.department.has(d.department_id)).toBe(true));
  });

  it('never double-books rooms, patients or doctors', () => {
    const rooms = L.activeAdmissions.map((a) => a.room_id);
    expect(new Set(rooms).size).toBe(rooms.length);
    const pats = L.activeAdmissions.map((a) => a.patient_id);
    expect(new Set(pats).size).toBe(pats.length);
    L.activeAdmissions.forEach((a) => expect(L.room.get(a.room_id).room_status).toBe('AVAILABLE'));
    const seen = new Set();
    db.appointments.filter((a) => a.status === 'Scheduled').forEach((a) => { const k = `${a.doctor_id}|${a.appointment_at}`; expect(seen.has(k)).toBe(false); seen.add(k); });
  });

  it('only schedules inactive doctors in the past', () => {
    db.appointments.filter((a) => !L.doctor.get(a.doctor_id).is_active).forEach((a) => expect(a.status).not.toBe('Scheduled'));
  });

  it('covers every status and payment method', () => {
    expect(new Set(db.appointments.map((a) => a.status))).toEqual(new Set(['Scheduled', 'Completed', 'Cancelled', 'No_show']));
    expect(new Set(db.admissions.map((a) => a.admission_status))).toEqual(new Set(['ADMITTED', 'DISCHARGED', 'TRANSFERRED']));
    expect(new Set(db.bills.map((b) => L.billInfo(b).status))).toEqual(new Set(['OPEN', 'PART_PAID', 'PAID', 'VOID']));
    expect(new Set(db.payments.map((p) => p.payment_method))).toEqual(new Set(['CASH', 'UPI', 'CARD', 'TRANSFER']));
    expect(new Set(db.rooms.map((r) => r.room_status))).toEqual(new Set(['AVAILABLE', 'MAINTENANCE']));
    expect(db.bills.some((b) => L.billInfo(b).overdue)).toBe(true);
    expect(db.appointments.filter((a) => a.appointment_at.startsWith(todayStr())).length).toBeGreaterThan(0);
    expect(db.medicalRecords.length).toBeGreaterThan(20);
    expect(L.completedWithoutRecord().length).toBeGreaterThan(0);
  });

  it('seed bill statuses already agree with their payments', () => {
    db.bills.forEach((b) => expect(L.billInfo(b).mismatch).toBe(false));
    L.paymentsByBill.forEach((ps, id) => ps.forEach((p) => expect(p.paid_at >= L.bill.get(id).issued_at.slice(0, 10)).toBe(true)));
  });

  it('is deterministic in shape for a given date', () => {
    const a = generateSeed(new Date(2026, 5, 15, 12)); const b = generateSeed(new Date(2026, 5, 15, 12));
    expect(JSON.stringify(a)).toBe(JSON.stringify(b));
  });
});

describe('appointments', () => {
  const book = (over = {}) => domain.appointments.book({ patient_id: 1, doctor_id: 1, date: day(40), time: '10:00', reason: 'Check-up', ...over });

  it('rejects inactive doctors, unknown patients and past times', async () => {
    await fails(book({ doctor_id: 17 }), /inactive/i);
    await fails(book({ patient_id: 9999 }), /does not exist/i);
    await fails(book({ date: day(-1) }), /future/i);
    await fails(book({ time: '07:00' }), /slots/i);
    await fails(book({ reason: ' ' }), /reason/i);
  });

  it('books, then blocks doctor and patient conflicts', async () => {
    const a = await book();
    expect(a.status).toBe('Scheduled');
    await fails(book({ patient_id: 2 }), /already has an appointment at this time/i); // same doctor, same slot
    await fails(book({ doctor_id: 2 }), /patient already has another appointment/i); // same patient, same slot
    await book({ patient_id: 2, doctor_id: 2 }); // different pair is fine
  });

  it('reschedules only scheduled appointments and re-validates the slot', async () => {
    const a = await book();
    const b = await book({ patient_id: 2, time: '11:00' });
    await fails(domain.appointments.reschedule(a.appointment_id, { date: day(40), time: '11:00' }), /already has an appointment/i);
    const moved = await domain.appointments.reschedule(a.appointment_id, { date: day(41), time: '09:30' });
    expect(moved.appointment_at).toBe(`${day(41)}T09:30:00`);
    await domain.appointments.setStatus(b.appointment_id, 'Cancelled');
    await fails(domain.appointments.reschedule(b.appointment_id, { date: day(42), time: '09:30' }), /only scheduled/i);
  });

  it('enforces the status workflow', async () => {
    const a = await book();
    await fails(domain.appointments.setStatus(a.appointment_id, 'Completed'), /future appointment/i);
    await domain.appointments.setStatus(a.appointment_id, 'Cancelled');
    await fails(domain.appointments.setStatus(a.appointment_id, 'Cancelled'), /already cancelled/i);
    const past = await repos.appointments.create({ patient_id: 3, doctor_id: 1, appointment_at: `${day(-1)}T10:00:00`, reason: 'x', status: 'Scheduled', created_at: toLocalISO(addDays(new Date(), -3)) });
    expect((await domain.appointments.setStatus(past.appointment_id, 'No_show')).status).toBe('No_show');
  });
});

describe('medical records and prescriptions', () => {
  it('links records to completed appointments exactly once', async () => {
    const appt = L.completedWithoutRecord()[0];
    const rec = await domain.medicalRecords.save({ appointment_id: appt.appointment_id, diagnosis: 'Test dx', symptoms: 'Test sx', treatment_notes: '', follow_up_date: '' });
    await refresh();
    expect(L.recordCtx(rec).patient.patient_id).toBe(appt.patient_id); // patient + doctor derive from the appointment
    expect(L.recordCtx(rec).doctor.doctor_id).toBe(appt.doctor_id);
    await fails(domain.medicalRecords.save({ appointment_id: appt.appointment_id, diagnosis: 'Again', symptoms: 'x' }), /already has a medical record/i);
    const sched = db.appointments.find((a) => a.status === 'Scheduled');
    await fails(domain.medicalRecords.save({ appointment_id: sched.appointment_id, diagnosis: 'x', symptoms: 'y' }), /completed appointment/i);
    await fails(domain.medicalRecords.save({ appointment_id: appt.appointment_id + 0.5, diagnosis: '', symptoms: '' }), /diagnosis|exist/i);
  });

  it('creates and edits multi-item prescriptions', async () => {
    const rec = db.medicalRecords[0];
    const item = (n) => ({ medicine_name: `Demo Med ${n}`, dosage: '1 tablet', frequency: 'Twice daily', duration_days: 5, quantity: 10 });
    const rx = await domain.prescriptions.save({ record_id: rec.record_id, prescribed_at: todayStr(), valid_until: day(30), instructions: 'x', items: [item(1), item(2), item(3)] });
    await refresh();
    expect(L.itemsByRx.get(rx.prescription_id).map((i) => i.item_no)).toEqual([1, 2, 3]);
    await domain.prescriptions.save({ prescribed_at: todayStr(), valid_until: day(20), instructions: 'edited', items: [item(9)] }, rx.prescription_id);
    await refresh();
    expect(L.itemsByRx.get(rx.prescription_id)).toHaveLength(1);
    expect(L.itemsByRx.get(rx.prescription_id)[0].medicine_name).toBe('Demo Med 9');
    await fails(domain.prescriptions.save({ record_id: rec.record_id, prescribed_at: todayStr(), valid_until: day(30), items: [] }), /at least one medicine/i);
    await fails(domain.prescriptions.save({ record_id: rec.record_id, prescribed_at: todayStr(), valid_until: day(-3), items: [item(1)] }), /before the prescribed/i);
    await fails(domain.prescriptions.save({ record_id: 99999, prescribed_at: todayStr(), valid_until: day(3), items: [item(1)] }), /does not exist/i);
    await fails(domain.prescriptions.save({ record_id: rec.record_id, prescribed_at: todayStr(), valid_until: day(3), items: [{ ...item(1), quantity: 0 }] }), /Complete every medicine row/i);
  });
});

describe('rooms and admissions', () => {
  const admitInput = (patient, room, over = {}) => ({ patient_id: patient.patient_id, room_id: room.room_id, admitting_doctor_id: 1, admission_reason: 'Observation', admitted_at: toLocalISO(new Date()).slice(0, 16), ...over });

  it('blocks occupied rooms, maintenance rooms, inactive doctors and double admission', async () => {
    const occupied = L.room.get(L.activeAdmissions[0].room_id);
    const maint = db.rooms.find((r) => r.room_status === 'MAINTENANCE');
    const p = freePatient();
    await fails(domain.admissions.admit(admitInput(p, occupied)), /already occupied/i);
    await fails(domain.admissions.admit(admitInput(p, maint)), /maintenance/i);
    await fails(domain.admissions.admit(admitInput(p, freeRoom(), { admitting_doctor_id: 17 })), /inactive/i);
    const already = L.patient.get(L.activeAdmissions[0].patient_id);
    await fails(domain.admissions.admit(admitInput(already, freeRoom())), /already admitted/i);
    await fails(domain.admissions.admit(admitInput(p, freeRoom(), { admitted_at: toLocalISO(addDays(new Date(), 3)) })), /future/i);
  });

  it('admit occupies the room; discharge releases it', async () => {
    const p = freePatient(); const room = freeRoom();
    const adm = await domain.admissions.admit(admitInput(p, room));
    await refresh();
    expect(L.roomInfo(room.room_id).status).toBe('OCCUPIED');
    expect(L.activeAdmissionByPatient.get(p.patient_id).admission_id).toBe(adm.admission_id);
    await fails(domain.rooms.save({ ...room, room_status: 'MAINTENANCE' }, room.room_id), /occupied/i);
    const out = await domain.admissions.discharge(adm.admission_id, { discharged_at: toLocalISO(new Date()) });
    expect(out.admission_status).toBe('DISCHARGED');
    expect(out.discharged_at).toBeTruthy();
    await refresh();
    expect(L.roomInfo(room.room_id).status).toBe('AVAILABLE');
    await fails(domain.admissions.discharge(adm.admission_id), /already discharged/i);
  });

  it('transfer releases the old room and occupies the new one', async () => {
    const p = freePatient(); const [r1, r2] = db.rooms.filter((r) => r.room_status === 'AVAILABLE' && !L.activeAdmissionByRoom.has(r.room_id));
    const adm = await domain.admissions.admit(admitInput(p, r1, { admitted_at: toLocalISO(addDays(new Date(), 0)).slice(0, 16) }));
    await refresh();
    await fails(domain.admissions.transfer(adm.admission_id, { room_id: r1.room_id }), /already in this room/i);
    const occupied = L.room.get(L.activeAdmissions.find((a) => a.admission_id !== adm.admission_id).room_id);
    await fails(domain.admissions.transfer(adm.admission_id, { room_id: occupied.room_id }), /occupied/i);
    const res = await domain.admissions.transfer(adm.admission_id, { room_id: r2.room_id, note: 'needs monitoring' });
    await refresh();
    expect(L.admission.get(adm.admission_id).admission_status).toBe('TRANSFERRED');
    expect(L.roomInfo(r1.room_id).status).toBe('AVAILABLE');
    expect(L.roomInfo(r2.room_id).status).toBe('OCCUPIED');
    const next = L.admission.get(res.to);
    expect(next.admission_status).toBe('ADMITTED');
    expect(next.patient_id).toBe(p.patient_id);
    expect(L.admissionCtx(next).previous.admission_id).toBe(adm.admission_id);
    expect(L.activeAdmissionByPatient.get(p.patient_id).admission_id).toBe(res.to);
  });

  it('protects rooms with history from deletion', async () => {
    const used = db.rooms.find((r) => L.admissionsByRoom.has(r.room_id));
    await fails(domain.rooms.remove(used.room_id), /admission record/i);
    const fresh = await domain.rooms.save({ room_number: '999', room_type: 'Private', department_id: 1, floor_no: 9, daily_rate: 4000, room_status: 'AVAILABLE' });
    await domain.rooms.remove(fresh.room_id);
    await fails(domain.rooms.save({ room_number: '101', room_type: 'Private', department_id: 1, floor_no: 1, daily_rate: 1, room_status: 'AVAILABLE' }), /already in use/i);
  });

  it('normalises misspelled room status from legacy data', async () => {
    const r = db.rooms[0];
    await localProvider.update('rooms', r.room_id, { room_status: 'avaliable ' });
    await refresh();
    expect(L.room.get(r.room_id).room_status).toBe('AVAILABLE');
  });
});

describe('billing and payments', () => {
  const newBill = (over = {}) => domain.bills.save({ patient_id: 1, admission_id: '', issued_at: todayStr(), due_at: day(15), total_amount: 1000, ...over });
  const pay = (bill, amount, method = 'CASH') => domain.payments.record({ bill_id: bill.bill_id, amount, payment_method: method });

  it('validates bills', async () => {
    const other = db.admissions.find((a) => a.patient_id !== 1);
    await fails(newBill({ patient_id: 9999 }), /does not exist/i);
    await fails(newBill({ admission_id: other.admission_id }), /different patient/i);
    await fails(newBill({ total_amount: 0 }), /at least 0.01/i);
    await fails(newBill({ due_at: day(-2) }), /before the issue date/i);
  });

  it('partial then full payment drives the status; overpayment is blocked', async () => {
    const bill = await newBill({ total_amount: 1000 });
    await fails(pay(bill, 0), /greater than zero/i);
    await fails(pay(bill, -5), /greater than zero/i);
    await fails(pay(bill, 1000.01), /exceeds the outstanding/i);
    await fails(pay(bill, 10, 'BITCOIN'), /method/i);
    await pay(bill, 400.5, 'UPI');
    await refresh();
    let info = L.billInfo(bill.bill_id);
    expect([info.paid, info.outstanding, info.status]).toEqual([400.5, 599.5, 'PART_PAID']);
    await fails(pay(bill, 600), /exceeds the outstanding/i);
    await pay(bill, 599.5, 'CARD');
    await refresh();
    info = L.billInfo(bill.bill_id);
    expect([info.paid, info.outstanding, info.status]).toEqual([1000, 0, 'PAID']);
    await fails(pay(bill, 1), /fully paid/i);
    await fails(domain.bills.void(bill.bill_id), /cannot be voided/i);
    expect(L.paymentsByBill.get(bill.bill_id)).toHaveLength(2);
  });

  it('does not trust a wrong stored status and can reconcile it', async () => {
    const bill = await newBill({ total_amount: 500 });
    await pay(bill, 100);
    await repos.bills.update(bill.bill_id, { bill_status: 'PAID' }); // corrupt on purpose
    await refresh();
    expect(L.billInfo(bill.bill_id)).toMatchObject({ status: 'PART_PAID', outstanding: 400, mismatch: true });
    expect(await domain.bills.reconcileStatuses()).toBe(1);
    await refresh();
    expect(L.bill.get(bill.bill_id).bill_status).toBe('PART_PAID');
  });

  it('voids unpaid bills, then refuses payments and edits', async () => {
    const bill = await newBill();
    await domain.bills.void(bill.bill_id);
    await fails(pay(bill, 10), /void/i);
    await fails(domain.bills.save({ due_at: day(30), issued_at: todayStr() }, bill.bill_id), /void/i);
  });

  it('locks the amount once payments exist but allows a new due date', async () => {
    const bill = await newBill({ total_amount: 800 });
    await pay(bill, 100);
    await domain.bills.save({ patient_id: 1, issued_at: todayStr(), due_at: day(45), total_amount: 1 }, bill.bill_id);
    await refresh();
    expect(L.bill.get(bill.bill_id)).toMatchObject({ total_amount: 800, due_at: day(45) });
  });

  it('flags overdue bills only when something is outstanding', async () => {
    const past = await domain.bills.save({ patient_id: 1, issued_at: day(-30), due_at: day(-10), total_amount: 300 });
    await refresh();
    expect(L.billInfo(past.bill_id).overdue).toBe(true);
    await pay(past, 300);
    await refresh();
    expect(L.billInfo(past.bill_id).overdue).toBe(false);
  });

  it('aggregates patient finance consistently', async () => {
    const f = L.patientFinance(db.bills.find((b) => L.billInfo(b).status === 'PART_PAID').patient_id);
    expect(f.billed - f.paid).toBeCloseTo(f.outstanding, 2);
  });
});

describe('directory rules', () => {
  const patient = (o = {}) => ({ first_name: 'Test', last_name: 'Person', date_of_birth: '1990-04-12', gender: 'Female', phone: '+91 90000 11111', email: 't@example.com', city: 'Pune', emergency_contact: 'Kin Person (Parent) · +91 90000 22222', ...o });

  it('registers patients with validation, duplicate detection and live age', async () => {
    await fails(domain.patients.save(patient({ email: 'nope' })), /valid email/i);
    await fails(domain.patients.save(patient({ phone: 'abc' })), /valid phone/i);
    await fails(domain.patients.save(patient({ date_of_birth: day(5) })), /future/i);
    const p = await domain.patients.save(patient());
    await fails(domain.patients.save(patient()), /already exists/i);
    await refresh();
    expect(L.patient.get(p.patient_id).registered_at).toBeTruthy();
    expect(L.patient.get(p.patient_id)).not.toHaveProperty('age');
    expect(calcAge('1990-04-12', new Date(2026, 3, 11))).toBe(35);
    expect(calcAge('1990-04-12', new Date(2026, 3, 12))).toBe(36);
    await domain.patients.remove(p.patient_id); // no history -> deletable
    await fails(domain.patients.remove(1), /can't be deleted/i);
  });

  it('keeps departments and doctors consistent', async () => {
    await fails(domain.departments.remove(1), /still has/i);
    await fails(domain.departments.save({ department_name: 'cardiology', is_active: true }), /already exists/i);
    await fails(domain.departments.save({ department_name: 'Cardiology', parent_department_id: 3, is_active: true }, 2), /sub-department|own parent/i);
    await fails(domain.doctors.save({ first_name: 'A', last_name: 'B', speciality: 'X', email: 'meera.iyer@caresphere.demo', department_id: 1, hire_date: '2020-01-01', consultation_fee: 100, is_active: true }), /already uses/i);
    await fails(domain.doctors.save({ ...db.doctors[1], reports_to_doctor_id: 2 }, 2), /themselves/i);
    await fails(domain.doctors.save({ ...db.doctors[0], reports_to_doctor_id: 2 }, 1), /report to themselves|reports to them/i);
    await fails(domain.doctors.save({ first_name: 'A', last_name: 'B', speciality: 'X', email: 'a@b.co', department_id: 10, hire_date: '2020-01-01', consultation_fee: 100, is_active: true }), /inactive/i);
    await fails(domain.doctors.remove(1), /can't be deleted/i);
    const d = await domain.departments.save({ department_name: 'Oncology', phone: '', parent_department_id: '', is_active: true });
    await domain.departments.remove(d.department_id);
  });
});

describe('timeline, search and storage safety', () => {
  it('builds a chronological timeline from stored data', async () => {
    const ev = buildEvents(L, { patientId: 18 });
    const types = ev.map((e) => e.type);
    ['registration', 'appointment_booked', 'admission', 'transfer', 'discharge', 'bill', 'payment'].forEach((t) => expect(types).toContain(t));
    expect([...ev].sort((a, b) => b.at.localeCompare(a.at))).toEqual(ev);
    const transfer = ev.find((e) => e.type === 'transfer');
    expect(transfer.detail).toMatch(/Room \d+ → Room \d+/);
    expect(ev.every((e) => e.patientId === 18)).toBe(true);
  });

  it('searches across entities and links to detail pages', () => {
    const p = db.patients[0];
    const groups = globalSearch(L, p.last_name);
    expect(groups.find((g) => g.key === 'patients').items.some((i) => i.to === `/patients/${p.patient_id}`)).toBe(true);
    expect(globalSearch(L, 'cardio').some((g) => g.key === 'departments')).toBe(true);
    expect(globalSearch(L, 'BILL-0001').find((g) => g.key === 'bills')).toBeTruthy();
    expect(globalSearch(L, 'zzzzzz')).toEqual([]);
  });

  it('recovers from malformed storage and resets to the seed', async () => {
    localStorage.setItem('caresphere:v1:data:patients', '{not json');
    localProvider._resetInit();
    expect((await localProvider.init()).status).toBe('recovered');
    await refresh();
    expect(db.patients.length).toBe(42);
    await domain.patients.save({ first_name: 'Temp', last_name: 'User', date_of_birth: '2000-01-01', gender: 'Male', phone: '+91 91111 22222', city: 'Pune', emergency_contact: 'Kin (Parent) · +91 90000 22222' });
    await refresh();
    expect(db.patients.length).toBe(43);
    await domain.system.resetDemoData();
    await refresh();
    expect(db.patients.length).toBe(42);
  });

  it('persists changes across a "refresh" (new provider init on same storage)', async () => {
    await domain.departments.save({ department_name: 'Persisted Dept', is_active: true });
    localProvider._resetInit();
    expect((await localProvider.init()).status).toBe('ok');
    await refresh();
    expect(db.departments.some((d) => d.department_name === 'Persisted Dept')).toBe(true);
  });
});
