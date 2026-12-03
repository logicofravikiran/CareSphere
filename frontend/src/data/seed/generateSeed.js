// Generates a fictional but relationally consistent demo dataset.
// All dates are relative to `now`, so the dashboard always has "today" data on first launch / reset.
// Deterministic PRNG => the same shape every time. NO real patient information is used.
import { toLocalISO, toDateStr, round2 } from '../../utils/format';
import { deriveBillStatus } from '../../utils/selectors';

function prng(seed) {
  return () => {
    seed |= 0; seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const DEPARTMENTS = [
  [1, 'General Medicine', null, '+91 22 5550 0101', true],
  [2, 'Cardiology', null, '+91 22 5550 0102', true],
  [3, 'Interventional Cardiology', 2, '+91 22 5550 0103', true],
  [4, 'Neurology', null, '+91 22 5550 0104', true],
  [5, 'Orthopedics', null, '+91 22 5550 0105', true],
  [6, 'Pediatrics', null, '+91 22 5550 0106', true],
  [7, 'Obstetrics & Gynecology', null, '+91 22 5550 0107', true],
  [8, 'Emergency Medicine', null, '+91 22 5550 0108', true],
  [9, 'Radiology', null, '+91 22 5550 0109', true],
  [10, 'Dermatology', null, '+91 22 5550 0110', false],
];

// id, dept, reportsTo, first, last, speciality, hired, fee, active
const DOCTORS = [
  [1, 1, null, 'Meera', 'Iyer', 'General Physician', '2012-04-16', 600, true],
  [2, 1, 1, 'Arjun', 'Rao', 'Internal Medicine', '2016-08-01', 500, true],
  [3, 1, 1, 'Kavita', 'Nair', 'Family Medicine', '2019-02-11', 450, true],
  [4, 2, null, 'Rohan', 'Mehta', 'Cardiologist', '2010-06-21', 1200, true],
  [5, 2, 4, 'Sneha', 'Kulkarni', 'Cardiologist', '2017-09-04', 1000, true],
  [6, 3, 4, 'Vikram', 'Sethi', 'Interventional Cardiologist', '2015-01-19', 1500, true],
  [7, 4, null, 'Ananya', 'Das', 'Neurologist', '2011-11-07', 1100, true],
  [8, 4, 7, 'Imran', 'Qureshi', 'Neurologist', '2018-03-26', 900, true],
  [9, 5, null, 'Priya', 'Menon', 'Orthopedic Surgeon', '2009-07-13', 1000, true],
  [10, 5, 9, 'Karan', 'Malhotra', 'Orthopedic Surgeon', '2020-05-18', 850, true],
  [11, 6, null, 'Neha', 'Bhatt', 'Pediatrician', '2013-10-14', 700, true],
  [12, 6, 11, 'Sanjay', 'Pillai', 'Pediatrician', '2021-01-25', 600, true],
  [13, 7, null, 'Farah', 'Khan', 'Gynecologist', '2012-12-03', 900, true],
  [14, 7, 13, 'Lakshmi', 'Reddy', 'Obstetrician', '2018-08-20', 850, true],
  [15, 8, null, 'Devansh', 'Joshi', 'Emergency Physician', '2014-02-24', 800, true],
  [16, 9, null, 'Tara', 'Banerjee', 'Radiologist', '2016-06-06', 700, true],
  [17, 10, null, 'Manish', 'Gupta', 'Dermatologist', '2015-09-14', 650, false],
];

const MALE = ['Aarav', 'Vihaan', 'Rahul', 'Siddharth', 'Amit', 'Rajesh', 'Suresh', 'Nikhil', 'Pranav', 'Harsh', 'Kiran', 'Deepak', 'Mohan', 'Yash', 'Varun', 'Ishaan', 'Gaurav', 'Anil', 'Sameer', 'Rohit', 'Tejas'];
const FEMALE = ['Aditi', 'Diya', 'Pooja', 'Riya', 'Sunita', 'Anjali', 'Shreya', 'Nisha', 'Meghna', 'Kriti', 'Swati', 'Radhika', 'Jyoti', 'Ritu', 'Sana', 'Tanvi', 'Bhavna', 'Isha', 'Nandini', 'Pallavi', 'Mira'];
const LAST = ['Sharma', 'Verma', 'Patel', 'Singh', 'Kapoor', 'Chopra', 'Desai', 'Bose', 'Chatterjee', 'Nambiar', 'Shetty', 'Agarwal', 'Joshi', 'Pandey', 'Mishra', 'Thakur', 'Saxena', 'Bhatia', 'Naidu', 'Fernandes', 'Khanna', 'Banerjee', 'Hegde', 'Ghosh', 'Trivedi', 'Kaur'];
const CITIES = ['Mumbai', 'Pune', 'Hyderabad', 'Bengaluru', 'Chennai', 'Kochi', 'Ahmedabad', 'Delhi', 'Kolkata', 'Jaipur'];
const AGES = [34, 29, 45, 52, 61, 38, 27, 41, 55, 8, 36, 64, 31, 47, 6, 58, 39, 71, 25, 49, 33, 44, 67, 30, 42, 12, 53, 37, 26, 48, 35, 59, 22, 68, 43, 9, 31, 40, 28, 54, 19, 62];

const REASONS = {
  1: ['Fever and body aches', 'General health check-up', 'Persistent cough', 'Fatigue and weakness', 'Blood pressure review'],
  2: ['Chest discomfort review', 'Palpitations', 'Routine cardiac check-up', 'Follow-up after tests'],
  3: ['Pre-procedure consultation', 'Post-procedure review'],
  4: ['Recurring headaches', 'Dizziness episodes', 'Numbness in hands'],
  5: ['Knee pain', 'Back pain', 'Sports injury review', 'Post-fracture follow-up'],
  6: ['Child vaccination', 'Childhood fever', 'Growth check-up'],
  7: ['Antenatal check-up', 'Routine gynecology visit', 'Follow-up consultation'],
  8: ['Minor injury', 'Acute abdominal pain'],
  9: ['Imaging consultation'],
  10: ['Skin rash'],
};

// [diagnosis, symptoms, treatment notes] — fictional demo content
const CLINICAL = {
  1: [['Seasonal viral fever', 'Fever, body ache, mild cough', 'Examined; observations recorded. Plan discussed with patient (demo data).'], ['Mild gastritis', 'Upper abdominal discomfort, nausea', 'Examined; dietary review noted. Follow-up if symptoms persist (demo data).'], ['Hypertension review', 'Occasional headache, routine BP check', 'Readings recorded; plan reviewed with patient (demo data).']],
  2: [['Palpitations — under evaluation', 'Irregular heartbeat, light-headedness', 'ECG reviewed; further tests scheduled (demo data).'], ['Stable angina review', 'Chest tightness on exertion', 'History taken; plan discussed (demo data).'], ['Routine cardiac check-up', 'No acute complaints', 'Check-up completed; findings recorded (demo data).']],
  4: [['Tension-type headache', 'Recurring headache, neck stiffness', 'Neurological exam recorded; plan discussed (demo data).'], ['Vertigo — under evaluation', 'Dizziness on standing', 'Examination recorded; tests advised (demo data).'], ['Peripheral numbness review', 'Tingling in hands', 'Examination recorded; follow-up planned (demo data).']],
  5: [['Knee strain', 'Knee pain on climbing stairs', 'Examined; imaging reviewed (demo data).'], ['Lower back strain', 'Back pain after lifting', 'Examined; mobility assessed (demo data).'], ['Post-fracture review', 'Mild ache at fracture site', 'Healing progress recorded (demo data).']],
  6: [['Childhood fever', 'Fever, reduced appetite', 'Examined; plan discussed with guardian (demo data).'], ['Routine growth check', 'No complaints', 'Growth parameters recorded (demo data).'], ['Seasonal cold', 'Runny nose, mild cough', 'Examined; observations recorded (demo data).']],
  7: [['Routine antenatal visit', 'No acute complaints', 'Visit completed; findings recorded (demo data).'], ['Menstrual irregularity review', 'Irregular cycles', 'History taken; tests advised (demo data).'], ['Post-procedure review', 'Mild discomfort', 'Recovery progress recorded (demo data).']],
  8: [['Minor laceration', 'Cut on forearm', 'Wound assessed and recorded (demo data).'], ['Abdominal pain — observation', 'Acute abdominal pain', 'Examined; observation advised (demo data).']],
  9: [['Imaging consultation', 'Referred for imaging review', 'Images reviewed; report recorded (demo data).']],
};

const MEDS = [
  ['Veloxin 250 (demo)', '1 tablet', 'Twice daily', 2], ['Cardiplex 5 (demo)', '1 tablet', 'Once daily', 1],
  ['Neurovita (demo)', '1 capsule', 'Once daily', 1], ['Gastrocalm (demo)', '10 ml', 'Three times daily', 3],
  ['Flexorin Gel (demo)', 'Apply thin layer', 'Twice daily', 0], ['Hydrasol ORS (demo)', '1 sachet', 'Three times daily', 3],
  ['Pedivit Drops (demo)', '5 drops', 'Once daily', 1], ['Calmora 10 (demo)', '1 tablet', 'At bedtime', 1],
  ['Respirex Syrup (demo)', '5 ml', 'Twice daily', 2], ['Osteomax (demo)', '1 tablet', 'Once daily', 1],
];
const RX_NOTES = ['Take as directed on the label.', 'Complete the full course unless advised otherwise.', 'Return for review at the follow-up visit.', 'Bring this prescription to the follow-up visit.'];

// number, type, dept, floor, daily rate, [status]
const ROOMS = [
  ['101', 'General Ward', 1, 1, 1800], ['102', 'General Ward', 1, 1, 1800], ['103', 'General Ward', 1, 1, 1800],
  ['104', 'ICU', 2, 1, 9000], ['105', 'ICU', 2, 1, 9000], ['106', 'Semi-Private', 8, 1, 3200],
  ['201', 'Semi-Private', 5, 2, 3200], ['202', 'Semi-Private', 5, 2, 3200], ['203', 'Semi-Private', 6, 2, 3200, 'MAINTENANCE'],
  ['204', 'General Ward', 6, 2, 1800], ['205', 'Private', 4, 2, 5500], ['206', 'Private', 4, 2, 5500],
  ['301', 'Private', 2, 3, 5500], ['302', 'Private', 2, 3, 5500], ['303', 'Private', 2, 3, 5500],
  ['304', 'Semi-Private', 3, 3, 3400], ['305', 'Deluxe', 7, 3, 8000], ['306', 'Deluxe', 7, 3, 8000, 'MAINTENANCE'],
  ['401', 'ICU', 4, 4, 9500], ['402', 'ICU', 4, 4, 9500, 'MAINTENANCE'], ['403', 'General Ward', 9, 4, 1800],
  ['404', 'Private', 7, 4, 5200], ['405', 'Semi-Private', 7, 4, 3200], ['406', 'Private', 1, 4, 5000],
];

export function generateSeed(now = new Date()) {
  const rand = prng(20260611);
  const pick = (arr) => arr[Math.floor(rand() * arr.length)];
  const int = (a, b) => a + Math.floor(rand() * (b - a + 1));
  const iso = (d) => toLocalISO(d);
  const at = (dayOffset, h, m = 0) => { const d = new Date(now); d.setDate(d.getDate() + dayOffset); d.setHours(h, m, 0, 0); return d; };
  const minusMin = (d, n) => new Date(d.getTime() - n * 60000);
  const plusMin = (d, n) => new Date(d.getTime() + n * 60000);
  const clampPast = (d) => (d > now ? minusMin(now, 2) : d);
  const dateOnly = (d) => toDateStr(d);

  /* ---------------- master data ---------------- */
  const departments = DEPARTMENTS.map(([id, name, parent, phone, active]) => ({ department_id: id, department_name: name, parent_department_id: parent, phone, is_active: active }));
  const doctors = DOCTORS.map(([id, dept, rep, f, l, spec, hired, fee, active]) => ({
    doctor_id: id, department_id: dept, reports_to_doctor_id: rep, first_name: f, last_name: l, speciality: spec,
    email: `${f}.${l}@caresphere.demo`.toLowerCase(), hire_date: hired, consultation_fee: fee, is_active: active,
  }));

  const patients = AGES.map((age, i) => {
    const male = i % 2 === 0;
    const first = male ? MALE[(i * 7) % MALE.length] : FEMALE[(i * 5) % FEMALE.length];
    const last = LAST[(i * 3 + 1) % LAST.length];
    const dob = at(-(age * 365 + int(5, 340)), 0);
    let reg;
    if (i < 30) reg = at(-int(25, 170), int(9, 16), int(0, 59));
    else if (i < 36) reg = at(-int(4, 19), int(9, 16), int(0, 59));
    else reg = at(-[0, 0, 1, 1, 2, 3][i - 36], int(9, 15), int(0, 59));
    if (reg > now) reg = minusMin(now, 45 + (i - 36) * 10);
    const kin = pick(['Spouse', 'Parent', 'Sibling', 'Friend', 'Child']);
    return {
      patient_id: i + 1, first_name: first, last_name: last, date_of_birth: dateOnly(dob), gender: male ? 'Male' : 'Female',
      phone: `+91 98${int(100, 999)} ${int(10000, 99999)}`, email: `${first}.${last}${i + 1}@example.com`.toLowerCase(),
      city: CITIES[(i * 3) % CITIES.length], registered_at: iso(reg),
      emergency_contact: `${pick(male ? FEMALE : MALE)} ${pick(LAST)} (${kin}) · +91 97${int(100, 999)} ${int(10000, 99999)}`,
    };
  });
  const patientById = new Map(patients.map((p) => [p.patient_id, p]));
  const doctorById = new Map(doctors.map((d) => [d.doctor_id, d]));
  const age = (p) => AGES[p.patient_id - 1];

  const rooms = ROOMS.map(([num, type, dept, floor, rate, status], i) => ({
    room_id: i + 1, room_number: num, room_type: type, department_id: dept, daily_rate: rate, floor_no: floor, room_status: status || 'AVAILABLE',
  }));
  const roomById = new Map(rooms.map((r) => [r.room_id, r]));

  /* ---------------- appointments ---------------- */
  const raw = [];
  const docSlots = new Set(); const patSlots = new Set(); const pdDay = new Set();
  const SLOTS = [[9, 0], [9, 30], [10, 0], [10, 30], [11, 0], [11, 30], [12, 0], [14, 0], [14, 30], [15, 0], [15, 30], [16, 0], [16, 30], [17, 0], [17, 30]];

  const tryAdd = ({ patient, doctor, when, reason, status, noRecord = false }) => {
    const ts = iso(when);
    if (iso(when) < patient.registered_at) return false;
    const dk = `${doctor.doctor_id}|${ts}`; const pk = `${patient.patient_id}|${ts}`; const dd = `${patient.patient_id}|${doctor.doctor_id}|${toDateStr(when)}`;
    if (docSlots.has(dk) || patSlots.has(pk) || pdDay.has(dd)) return false;
    docSlots.add(dk); patSlots.add(pk); pdDay.add(dd);
    const lead = at(0, 0); lead.setTime(when.getTime() - int(1, 10) * 86400000 - int(0, 8) * 3600000);
    let created = lead < new Date(patient.registered_at) ? plusMin(new Date(patient.registered_at), 10) : lead;
    if (created > now) created = minusMin(now, 1);
    if (created > when) created = minusMin(when, 30);
    raw.push({ patient_id: patient.patient_id, doctor_id: doctor.doctor_id, appointment_at: ts, reason, status, created_at: iso(created), noRecord, _when: when });
    return true;
  };

  // Guaranteed "today" appointments so the dashboard and calendar are populated.
  const todayPlan = [[2, 1, 9, 0], [4, 4, 10, 30], [6, 7, 12, 0], [10, 11, 14, 30], [8, 9, 16, 0], [14, 13, 17, 30]];
  const todayRows = todayPlan.map(([pid, did, h, m]) => ({ pid, did, when: at(0, h, m) }));
  const pastToday = todayRows.filter((r) => r.when < now);
  const lastPast = pastToday.length ? pastToday[pastToday.length - 1] : null;
  todayRows.forEach((r) => {
    const doc = doctorById.get(r.did);
    const past = r.when < now;
    tryAdd({
      patient: patientById.get(r.pid), doctor: doc, when: r.when, reason: pick(REASONS[doc.department_id] || REASONS[1]),
      status: past && r !== lastPast ? 'Completed' : 'Scheduled', noRecord: past && r !== lastPast,
    });
  });

  let guard = 0;
  while (raw.length < 135 && guard++ < 4000) {
    const pidx = rand() < 0.45 ? int(0, 13) : int(0, 35);
    const patient = patients[pidx];
    const child = age(patient) < 14;
    const female = patient.gender === 'Female';
    const depts = child ? [6, 6, 1] : female ? [1, 2, 4, 5, 7, 7, 3, 9] : [1, 2, 3, 4, 5, 8, 9];
    const dept = pick(depts);
    const candidates = doctors.filter((d) => d.department_id === dept);
    let doctor = pick(candidates);
    const off = int(-60, 14);
    const [h, m] = pick(SLOTS);
    const when = at(off, h, m);
    if (!doctor.is_active && off > -30) doctor = doctors.find((d) => d.is_active && d.department_id === 1);
    if (!doctor.is_active && dept === 10) continue;
    let status;
    if (when < now) { const r = rand(); status = r < 0.78 ? 'Completed' : r < 0.89 ? 'Cancelled' : 'No_show'; }
    else status = rand() < 0.93 ? 'Scheduled' : 'Cancelled';
    // A couple of historic visits to the (now inactive) dermatologist
    tryAdd({ patient, doctor, when, reason: pick(REASONS[doctor.department_id] || REASONS[1]), status });
  }
  // Two historic dermatology visits (inactive doctor is only ever used in the past)
  [[5, -55, 10, 0], [11, -48, 15, 0]].forEach(([pid, off, h, m]) => tryAdd({ patient: patientById.get(pid), doctor: doctorById.get(17), when: at(off, h, m), reason: 'Skin rash', status: 'Completed' }));

  raw.sort((a, b) => a.appointment_at.localeCompare(b.appointment_at));
  const appointments = raw.map((r, i) => ({
    appointment_id: i + 1, patient_id: r.patient_id, doctor_id: r.doctor_id, appointment_at: r.appointment_at, reason: r.reason, status: r.status, created_at: r.created_at,
  }));
  const noRecord = new Set(raw.map((r, i) => (r.noRecord ? i + 1 : null)).filter(Boolean));

  /* ---------------- medical records / prescriptions ---------------- */
  const medicalRecords = []; const prescriptions = []; const prescriptionItems = [];
  appointments.filter((a) => a.status === 'Completed' && !noRecord.has(a.appointment_id)).forEach((a) => {
    if (rand() > 0.8) return; // ~20% of completed visits are still awaiting a record
    const doc = doctorById.get(a.doctor_id);
    const pool = CLINICAL[doc.department_id === 3 ? 2 : doc.department_id === 10 ? 1 : doc.department_id] || CLINICAL[1];
    const [diagnosis, symptoms, treatment_notes] = pick(pool);
    const recordedAt = clampPast(plusMin(new Date(a.appointment_at), int(25, 60)));
    const record = {
      record_id: medicalRecords.length + 1, appointment_id: a.appointment_id, diagnosis, symptoms, treatment_notes,
      recorded_at: iso(recordedAt), follow_up_date: rand() < 0.45 ? dateOnly(new Date(recordedAt.getTime() + int(7, 30) * 86400000)) : null,
    };
    medicalRecords.push(record);
    if (rand() < 0.65) {
      const rxId = prescriptions.length + 1;
      prescriptions.push({
        prescription_id: rxId, record_id: record.record_id, prescribed_at: record.recorded_at,
        valid_until: dateOnly(new Date(recordedAt.getTime() + 30 * 86400000)), instructions: `${pick(RX_NOTES)} (Demo prescription — fictional data.)`,
      });
      const n = int(1, 3); const used = new Set();
      for (let k = 1; k <= n; k++) {
        let med; do { med = pick(MEDS); } while (used.has(med[0])); used.add(med[0]);
        const days = pick([3, 5, 7, 10, 14]);
        prescriptionItems.push({ prescription_id: rxId, item_no: k, medicine_name: med[0], dosage: med[1], frequency: med[2], duration_days: days, quantity: med[3] === 0 ? 1 : med[3] * days });
      }
    }
  });

  /* ---------------- admissions (active, discharged, transferred chains) ---------------- */
  const A = [];
  const adm = (patient, room, doc, startOff, startH, endOff, endH, status, reason, startAt, endAt) => A.push({
    patient_id: patient, room_id: room, admitting_doctor_id: doc, admitted_at: startAt || iso(at(startOff, startH)),
    discharged_at: endAt || (endOff == null ? null : iso(at(endOff, endH))), admission_status: status, admission_reason: reason,
  });
  // Active
  adm(3, 1, 2, -3, 10, null, 0, 'ADMITTED', 'Observation after viral fever');
  adm(5, 4, 5, -2, 14, null, 0, 'ADMITTED', 'Cardiac monitoring');
  adm(9, 8, 10, -6, 11, null, 0, 'ADMITTED', 'Post-operative care after knee procedure');
  adm(17, 14, 4, -1, 16, null, 0, 'ADMITTED', 'Chest pain evaluation');
  adm(22, 17, 14, -1, 9, null, 0, 'ADMITTED', 'Gynecological procedure recovery');
  // Transfer chain 1: ICU -> private room, still admitted
  const t1 = iso(at(-4, 15));
  adm(12, 19, 7, -8, 10, null, 0, 'TRANSFERRED', 'Neurological observation', null, t1);
  adm(12, 12, 7, null, 0, null, 0, 'ADMITTED', 'Neurological observation', t1, null);
  // Discharged
  adm(14, 2, 3, -40, 9, -36, 11, 'DISCHARGED', 'Dehydration and rest');
  adm(7, 7, 10, -30, 12, -27, 11, 'DISCHARGED', 'Recovery after fracture fixation');
  adm(16, 15, 5, -25, 10, -20, 12, 'DISCHARGED', 'Cardiac observation');
  adm(20, 11, 8, -18, 9, -14, 11, 'DISCHARGED', 'Migraine evaluation');
  adm(1, 3, 1, -12, 9, -10, 10, 'DISCHARGED', 'Viral infection observation');
  // Transfer chain 2: ICU -> private room, discharged
  const t2 = iso(at(-19, 11));
  adm(18, 5, 4, -22, 9, null, 0, 'TRANSFERRED', 'Cardiac event observation', null, t2);
  adm(18, 13, 4, null, 0, -14, 10, 'DISCHARGED', 'Cardiac event observation', t2, null);
  A.sort((a, b) => a.admitted_at.localeCompare(b.admitted_at));
  const admissions = A.map((a, i) => ({ admission_id: i + 1, ...a }));

  /* ---------------- bills & payments ---------------- */
  const bills = []; const payments = []; let key = 1;
  const addBill = ({ patient_id, admission_id = null, issued, dueDays, total, void: isVoid = false, pay = [] }) => {
    const b = { _k: key++, patient_id, admission_id, issued_at: iso(issued), due_at: dateOnly(new Date(issued.getTime() + dueDays * 86400000)), total_amount: round2(total), bill_status: 'OPEN' };
    let paid = 0;
    pay.forEach(([frac, method, delayDays], idx) => {
      const amount = idx === pay.length - 1 && frac === 'rest' ? round2(total - paid) : round2(total * frac);
      const paidAt = clampPast(new Date(issued.getTime() + (delayDays ?? idx) * 86400000 + int(1, 6) * 3600000));
      payments.push({ _b: b._k, paid_at: iso(paidAt), amount, payment_method: method });
      paid += amount;
    });
    b.bill_status = isVoid ? 'VOID' : deriveBillStatus(b, paid);
    bills.push(b);
  };
  const days = (a) => Math.max(1, Math.ceil((new Date(a.discharged_at) - new Date(a.admitted_at)) / 86400000));
  const adById = (pid, status) => admissions.find((a) => a.patient_id === pid && a.admission_status === status);
  const extra = () => Math.round(int(800, 6000) / 50) * 50;
  const dBill = (pid, dueDays, pay, icuExtra = 0) => {
    const a = adById(pid, 'DISCHARGED');
    addBill({ patient_id: pid, admission_id: a.admission_id, issued: plusMin(new Date(a.discharged_at), 60), dueDays, total: days(a) * roomById.get(a.room_id).daily_rate + extra() + icuExtra, pay });
  };
  dBill(14, 15, [[0.6, 'UPI', 0], ['rest', 'CARD', 2]]);
  dBill(7, 15, [['rest', 'TRANSFER', 1]]);
  dBill(16, 15, [[0.55, 'CARD', 1]]);              // part paid, overdue
  dBill(20, 7, []);                                   // open, overdue
  dBill(1, 15, [['rest', 'CASH', 0]]);
  dBill(18, 15, [[0.4, 'UPI', 1]], 3 * 9000);        // includes the ICU days before the transfer
  const activeIcu = adById(5, 'ADMITTED');
  addBill({ patient_id: 5, admission_id: activeIcu.admission_id, issued: at(-1, 18), dueDays: 14, total: 2 * 9000 + 4500, pay: [[0.45, 'CASH', 0]] });

  const scen = [[['rest', 'CASH', 0]], [['rest', 'UPI', 0]], [], [['rest', 'CARD', 1]], [[0.5, 'UPI', 1]], [['rest', 'TRANSFER', 2]]];
  const consults = appointments.filter((a) => a.status === 'Completed' && new Date(a.appointment_at) < now);
  let c = 0;
  consults.forEach((a, i) => {
    if (i % 3 !== 0) return; // ~1/3 of completed visits are billed
    const doc = doctorById.get(a.doctor_id);
    const when = new Date(a.appointment_at);
    const isVoid = c === 1 || c === 7; // two voided bills
    addBill({ patient_id: a.patient_id, issued: clampPast(plusMin(when, 45)), dueDays: 15, total: doc.consultation_fee, void: isVoid, pay: isVoid ? [] : scen[c % scen.length] });
    c++;
  });

  bills.sort((a, b) => a.issued_at.localeCompare(b.issued_at));
  const kmap = new Map(); bills.forEach((b, i) => { kmap.set(b._k, i + 1); });
  const finalBills = bills.map((b) => { const { _k, ...rest } = b; return { bill_id: kmap.get(_k), ...rest }; });
  payments.sort((a, b) => a.paid_at.localeCompare(b.paid_at));
  const finalPayments = payments.map((p, i) => ({ payment_id: i + 1, bill_id: kmap.get(p._b), paid_at: p.paid_at, amount: p.amount, payment_method: p.payment_method }));

  return { departments, doctors, patients, appointments, medicalRecords, prescriptions, prescriptionItems, rooms, admissions, bills: finalBills, payments: finalPayments };
}
