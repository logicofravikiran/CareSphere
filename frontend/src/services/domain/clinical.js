// Appointments, medical records, prescriptions.
import { repos, snapshot } from '../repositories';
import { checker, reject, isBlank, isInt, ValidationError } from '../../utils/validators';
import { APPT_STATUS, SCHEDULE } from '../../utils/constants';
import { busySlots, patientBusySlots, timeSlots } from '../../utils/scheduling';
import { parseDate, toLocalISO, toDateStr, todayStr, fmtDate, fmtDateTime, isRealDate, addDays, startOfDay, doctorName } from '../../utils/format';

const trim = (v) => (v == null ? '' : String(v).trim());
const SLOT_SET = new Set(timeSlots());

/* ------------------------------ appointments ------------------------------ */
/** Shared validation for booking and rescheduling. Returns the normalised ISO timestamp. */
function validateSlot(db, { patient_id, doctor_id, date, time }, c, { excludeId = null, checkPatient = true } = {}) {
  const patient = db.patients.find((p) => p.patient_id === Number(patient_id));
  const doctor = db.doctors.find((d) => d.doctor_id === Number(doctor_id));
  if (checkPatient) {
    if (isBlank(patient_id)) c.fail('patient_id', 'Select a patient.');
    else if (!patient) c.fail('patient_id', 'This patient does not exist.');
  }
  if (isBlank(doctor_id)) c.fail('doctor_id', 'Select a doctor.');
  else if (!doctor) c.fail('doctor_id', 'This doctor does not exist.');
  else if (!doctor.is_active) c.fail('doctor_id', `${doctorName(doctor)} is inactive and cannot receive new appointments.`);

  if (isBlank(date)) c.fail('date', 'Select an appointment date.');
  else if (!isRealDate(date)) c.fail('date', 'Enter a valid date.');
  if (isBlank(time)) c.fail('time', 'Select a time slot.');
  else if (!SLOT_SET.has(time)) c.fail('time', `Appointments run ${String(SCHEDULE.startHour).padStart(2, '0')}:00–${SCHEDULE.endHour}:00 in ${SCHEDULE.slotMinutes}-minute slots.`);
  if (c.errors.date || c.errors.time) return null;

  const when = parseDate(`${date}T${time}:00`);
  if (when <= new Date()) { c.fail(isRealDate(date) && date === todayStr() ? 'time' : 'date', 'Appointments must be scheduled in the future.'); return null; }
  if (when > addDays(startOfDay(new Date()), SCHEDULE.maxDaysAhead)) { c.fail('date', `Appointments can be booked at most ${SCHEDULE.maxDaysAhead} days ahead.`); return null; }
  if (patient && new Date(patient.registered_at) > when) c.fail('date', 'The appointment cannot be before the patient was registered.');

  if (doctor && doctor.is_active) {
    if (busySlots(db.appointments, doctor.doctor_id, date, excludeId).has(time)) c.fail('time', `${doctorName(doctor)} already has an appointment at this time. Choose another slot.`);
  }
  if (checkPatient && patient) {
    if (patientBusySlots(db.appointments, patient.patient_id, date, excludeId).has(time)) c.fail('time', 'This patient already has another appointment at this time.');
    const same = db.appointments.find((a) => a.appointment_id !== excludeId && a.status === APPT_STATUS.SCHEDULED && a.patient_id === patient.patient_id && a.doctor_id === Number(doctor_id) && toDateStr(parseDate(a.appointment_at)) === date);
    if (same && !c.errors.time) c.fail('time', `This patient already has a scheduled appointment with this doctor on ${fmtDate(date)}.`);
  }
  return `${date}T${time}:00`;
}

export const appointments = {
  async book(input) {
    const db = await snapshot();
    const c = checker();
    c.required('reason', trim(input.reason), 'Reason for visit');
    const at = validateSlot(db, input, c);
    c.throwIfInvalid('This appointment cannot be booked yet — see the highlighted fields.');
    return repos.appointments.create({
      patient_id: Number(input.patient_id), doctor_id: Number(input.doctor_id), appointment_at: at,
      reason: trim(input.reason), status: APPT_STATUS.SCHEDULED, created_at: toLocalISO(new Date()),
    });
  },

  async reschedule(id, input) {
    const db = await snapshot();
    const appt = db.appointments.find((a) => a.appointment_id === id);
    if (!appt) reject('Appointment not found.');
    if (appt.status !== APPT_STATUS.SCHEDULED) reject(`Only scheduled appointments can be rescheduled (this one is ${appt.status.replace('_', ' ').toLowerCase()}).`);
    const c = checker();
    const doctor_id = input.doctor_id ?? appt.doctor_id;
    c.required('reason', trim(input.reason ?? appt.reason), 'Reason for visit');
    const at = validateSlot(db, { patient_id: appt.patient_id, doctor_id, date: input.date, time: input.time }, c, { excludeId: id });
    c.throwIfInvalid('This appointment cannot be rescheduled — see the highlighted fields.');
    return repos.appointments.update(id, { doctor_id: Number(doctor_id), appointment_at: at, reason: trim(input.reason ?? appt.reason) });
  },

  /** Cancel / complete / no-show with workflow rules. */
  async setStatus(id, status) {
    const db = await snapshot();
    const appt = db.appointments.find((a) => a.appointment_id === id);
    if (!appt) reject('Appointment not found.');
    if (!Object.values(APPT_STATUS).includes(status)) reject('Unknown appointment status.');
    if (appt.status !== APPT_STATUS.SCHEDULED) reject(`This appointment is already ${appt.status.replace('_', ' ').toLowerCase()} and can no longer be changed.`);
    if (status === APPT_STATUS.SCHEDULED) reject('Use reschedule to change a scheduled appointment.');
    if ((status === APPT_STATUS.COMPLETED || status === APPT_STATUS.NO_SHOW) && toDateStr(parseDate(appt.appointment_at)) > todayStr()) {
      reject(`A future appointment (${fmtDateTime(appt.appointment_at)}) can't be marked ${status === APPT_STATUS.COMPLETED ? 'completed' : 'no-show'} yet. Cancel or reschedule it instead.`);
    }
    return repos.appointments.update(id, { status });
  },
};

/* ------------------------------ medical records ------------------------------ */
export const medicalRecords = {
  async save(input, id = null) {
    const db = await snapshot();
    const c = checker();
    const existing = id != null ? db.medicalRecords.find((r) => r.record_id === id) : null;
    if (id != null && !existing) reject('Medical record not found.');
    const apptId = id != null ? existing.appointment_id : Number(input.appointment_id);
    const appt = db.appointments.find((a) => a.appointment_id === apptId);
    if (isBlank(apptId) || Number.isNaN(apptId)) c.fail('appointment_id', 'Select the appointment this record belongs to.');
    else if (!appt) c.fail('appointment_id', 'This appointment does not exist.');
    else if (appt.status !== APPT_STATUS.COMPLETED) c.fail('appointment_id', 'A medical record can only be created for a completed appointment.');
    else if (id == null && db.medicalRecords.some((r) => r.appointment_id === apptId)) c.fail('appointment_id', 'This appointment already has a medical record.');
    c.required('diagnosis', trim(input.diagnosis), 'Diagnosis');
    c.required('symptoms', trim(input.symptoms), 'Symptoms');
    if (!isBlank(input.follow_up_date)) {
      c.date('follow_up_date', input.follow_up_date, 'Follow-up date');
      if (!c.errors.follow_up_date && appt && input.follow_up_date < toDateStr(parseDate(appt.appointment_at))) c.fail('follow_up_date', 'Follow-up date cannot be before the appointment date.');
    }
    c.throwIfInvalid();
    const row = { diagnosis: trim(input.diagnosis), symptoms: trim(input.symptoms), treatment_notes: trim(input.treatment_notes) || null, follow_up_date: input.follow_up_date || null };
    if (id == null) return repos.medicalRecords.create({ appointment_id: apptId, ...row, recorded_at: toLocalISO(new Date()) });
    return repos.medicalRecords.update(id, row);
  },
};

/* -------------------------------- prescriptions -------------------------------- */
function validateItems(items, c) {
  if (!Array.isArray(items) || items.length === 0) { c.fail('items', 'Add at least one medicine.'); return; }
  if (items.length > 20) c.fail('items', 'A prescription can contain at most 20 medicines.');
  const itemErrors = {};
  items.forEach((it, i) => {
    const e = {};
    if (isBlank(it.medicine_name)) e.medicine_name = 'Medicine name is required.';
    if (isBlank(it.dosage)) e.dosage = 'Dosage is required.';
    if (isBlank(it.frequency)) e.frequency = 'Frequency is required.';
    if (!isInt(it.duration_days) || Number(it.duration_days) < 1 || Number(it.duration_days) > 365) e.duration_days = 'Enter 1–365 days.';
    if (!isInt(it.quantity) || Number(it.quantity) < 1 || Number(it.quantity) > 10000) e.quantity = 'Enter a whole number ≥ 1.';
    if (Object.keys(e).length) itemErrors[i] = e;
  });
  if (Object.keys(itemErrors).length) { c.errors.itemErrors = itemErrors; c.fail('items', 'Complete every medicine row (name, dosage, frequency, days, quantity).'); }
}

export const prescriptions = {
  async save(input, id = null) {
    const db = await snapshot();
    const c = checker();
    const existing = id != null ? db.prescriptions.find((p) => p.prescription_id === id) : null;
    if (id != null && !existing) reject('Prescription not found.');
    const recordId = id != null ? existing.record_id : Number(input.record_id);
    if (isBlank(recordId) || Number.isNaN(recordId)) c.fail('record_id', 'Select the medical record this prescription belongs to.');
    else if (!db.medicalRecords.some((r) => r.record_id === recordId)) c.fail('record_id', 'This medical record does not exist.');
    c.required('prescribed_at', input.prescribed_at, 'Prescribed date').date('prescribed_at', input.prescribed_at, 'Prescribed date');
    c.required('valid_until', input.valid_until, 'Valid until').date('valid_until', input.valid_until, 'Valid until');
    if (!c.errors.prescribed_at && !isBlank(input.prescribed_at) && input.prescribed_at > todayStr()) c.fail('prescribed_at', 'Prescribed date cannot be in the future.');
    if (!c.errors.valid_until && !c.errors.prescribed_at && input.valid_until < input.prescribed_at) c.fail('valid_until', 'Valid-until date cannot be before the prescribed date.');
    validateItems(input.items, c);
    if (!c.valid) {
      const { itemErrors, ...rest } = c.errors;
      throw Object.assign(new ValidationError('Please fix the highlighted fields and try again.', rest), { itemErrors: itemErrors || {} });
    }

    const row = { prescribed_at: input.prescribed_at.length === 10 ? `${input.prescribed_at}T${toLocalISO(new Date()).slice(11)}` : input.prescribed_at, valid_until: input.valid_until, instructions: trim(input.instructions) || null };
    let rx;
    if (id == null) rx = await repos.prescriptions.create({ record_id: recordId, ...row });
    else { rx = await repos.prescriptions.update(id, { valid_until: row.valid_until, instructions: row.instructions, prescribed_at: existing.prescribed_at.slice(0, 10) === input.prescribed_at.slice(0, 10) ? existing.prescribed_at : row.prescribed_at }); await repos.prescriptionItems.removeWhere((i) => i.prescription_id === id); }
    for (let k = 0; k < input.items.length; k++) {
      const it = input.items[k];
      await repos.prescriptionItems.create({
        prescription_id: rx.prescription_id, item_no: k + 1, medicine_name: trim(it.medicine_name), dosage: trim(it.dosage),
        frequency: trim(it.frequency), duration_days: Number(it.duration_days), quantity: Number(it.quantity),
      });
    }
    return rx;
  },
};
