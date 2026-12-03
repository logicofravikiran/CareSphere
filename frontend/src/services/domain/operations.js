// Rooms and admissions (admit / discharge / transfer).
import { repos, snapshot } from '../repositories';
import { checker, reject, isBlank } from '../../utils/validators';
import { ADMISSION_STATUS, ROOM_STATUS, ROOM_TYPES, normalizeRoomStatus } from '../../utils/constants';
import { parseDate, toLocalISO, fullName, doctorName, fmtDateTime, plural } from '../../utils/format';

const trim = (v) => (v == null ? '' : String(v).trim());
const numOrNull = (v) => (v === '' || v == null ? null : Number(v));
const SKEW_MS = 5 * 60 * 1000; // tolerate small clock differences on "now" inputs

const activeAdmissionOfRoom = (db, roomId) => db.admissions.find((a) => a.room_id === roomId && a.admission_status === ADMISSION_STATUS.ADMITTED);

/* ---------------------------------- rooms ---------------------------------- */
export const rooms = {
  async save(input, id = null) {
    const db = await snapshot();
    const c = checker();
    const number = trim(input.room_number);
    c.required('room_number', number, 'Room number');
    if (number && db.rooms.some((r) => r.room_id !== id && r.room_number.toLowerCase() === number.toLowerCase())) c.fail('room_number', 'This room number is already in use.');
    c.oneOf('room_type', input.room_type, ROOM_TYPES, 'Room type');
    c.required('department_id', input.department_id, 'Department');
    if (!isBlank(input.department_id) && !db.departments.some((d) => d.department_id === Number(input.department_id))) c.fail('department_id', 'Selected department does not exist.');
    c.required('floor_no', input.floor_no, 'Floor');
    if (!isBlank(input.floor_no)) c.number('floor_no', input.floor_no, 'Floor', { min: 0, max: 100, int: true });
    c.required('daily_rate', input.daily_rate, 'Daily rate');
    if (!isBlank(input.daily_rate)) c.number('daily_rate', input.daily_rate, 'Daily rate', { min: 0, max: 1000000 });
    const status = normalizeRoomStatus(input.room_status);
    if (id != null) {
      const occupied = activeAdmissionOfRoom(db, id);
      if (occupied && status === ROOM_STATUS.MAINTENANCE) c.fail('room_status', `This room is occupied by ${fullName(db.patients.find((p) => p.patient_id === occupied.patient_id))}. Discharge or transfer the patient before setting it to maintenance.`);
    }
    c.throwIfInvalid();
    const row = { room_number: number, room_type: input.room_type, department_id: Number(input.department_id), floor_no: Number(input.floor_no), daily_rate: Number(input.daily_rate), room_status: status };
    return id == null ? repos.rooms.create(row) : repos.rooms.update(id, row);
  },

  async remove(id) {
    const db = await snapshot();
    const history = db.admissions.filter((a) => a.room_id === id).length;
    if (history) reject(`This room can't be deleted because it appears in ${plural(history, 'admission record')}. Set it to maintenance to take it out of service instead.`);
    await repos.rooms.remove(id);
  },
};

/* -------------------------------- admissions -------------------------------- */
function assertRoomAssignable(db, roomId, c, field = 'room_id') {
  const room = db.rooms.find((r) => r.room_id === Number(roomId));
  if (isBlank(roomId)) { c.fail(field, 'Select a room.'); return null; }
  if (!room) { c.fail(field, 'This room does not exist.'); return null; }
  if (room.room_status === ROOM_STATUS.MAINTENANCE) { c.fail(field, `Room ${room.room_number} is under maintenance and cannot be assigned.`); return null; }
  const occ = activeAdmissionOfRoom(db, room.room_id);
  if (occ) { c.fail(field, `Room ${room.room_number} is already occupied by ${fullName(db.patients.find((p) => p.patient_id === occ.patient_id))}.`); return null; }
  return room;
}

export const admissions = {
  async admit(input) {
    const db = await snapshot();
    const c = checker();
    const patient = db.patients.find((p) => p.patient_id === Number(input.patient_id));
    if (isBlank(input.patient_id)) c.fail('patient_id', 'Select a patient.');
    else if (!patient) c.fail('patient_id', 'This patient does not exist.');
    else {
      const active = db.admissions.find((a) => a.patient_id === patient.patient_id && a.admission_status === ADMISSION_STATUS.ADMITTED);
      if (active) c.fail('patient_id', `${fullName(patient)} is already admitted (Room ${db.rooms.find((r) => r.room_id === active.room_id)?.room_number}). Discharge or transfer them first.`);
    }
    const doctor = db.doctors.find((d) => d.doctor_id === Number(input.admitting_doctor_id));
    if (isBlank(input.admitting_doctor_id)) c.fail('admitting_doctor_id', 'Select the admitting doctor.');
    else if (!doctor) c.fail('admitting_doctor_id', 'This doctor does not exist.');
    else if (!doctor.is_active) c.fail('admitting_doctor_id', `${doctorName(doctor)} is inactive and cannot admit patients.`);
    assertRoomAssignable(db, input.room_id, c);
    c.required('admission_reason', trim(input.admission_reason), 'Admission reason');
    const when = parseDate(input.admitted_at);
    if (isBlank(input.admitted_at) || !when) c.fail('admitted_at', 'Enter a valid admission date and time.');
    else if (when.getTime() > Date.now() + SKEW_MS) c.fail('admitted_at', 'Admission time cannot be in the future.');
    else if (patient && when < new Date(patient.registered_at) - SKEW_MS) c.fail('admitted_at', 'Admission cannot be before the patient was registered.');
    c.throwIfInvalid('The patient cannot be admitted yet — see the highlighted fields.');
    return repos.admissions.create({
      patient_id: Number(input.patient_id), room_id: Number(input.room_id), admitted_at: toLocalISO(when), discharged_at: null,
      admitting_doctor_id: Number(input.admitting_doctor_id), admission_reason: trim(input.admission_reason), admission_status: ADMISSION_STATUS.ADMITTED,
    });
  },

  /** Discharge: status -> DISCHARGED, set discharge time. The room is released automatically
   *  because occupancy is derived from active admissions (no separate flag to forget to reset). */
  async discharge(id, { discharged_at } = {}) {
    const db = await snapshot();
    const a = db.admissions.find((x) => x.admission_id === id);
    if (!a) reject('Admission not found.');
    if (a.admission_status !== ADMISSION_STATUS.ADMITTED) reject(`This admission is already ${a.admission_status.toLowerCase()} and cannot be discharged again.`);
    const when = parseDate(discharged_at || new Date());
    const c = checker();
    if (!when) c.fail('discharged_at', 'Enter a valid discharge date and time.');
    else if (when < parseDate(a.admitted_at)) c.fail('discharged_at', `Discharge cannot be before admission (${fmtDateTime(a.admitted_at)}).`);
    else if (when.getTime() > Date.now() + SKEW_MS) c.fail('discharged_at', 'Discharge time cannot be in the future.');
    c.throwIfInvalid();
    return repos.admissions.update(id, { admission_status: ADMISSION_STATUS.DISCHARGED, discharged_at: toLocalISO(when) });
  },

  /** Transfer: closes the current admission as TRANSFERRED and opens a continuing admission in the new room. */
  async transfer(id, { room_id, transferred_at, note } = {}) {
    const db = await snapshot();
    const a = db.admissions.find((x) => x.admission_id === id);
    if (!a) reject('Admission not found.');
    if (a.admission_status !== ADMISSION_STATUS.ADMITTED) reject('Only an active (admitted) patient can be transferred.');
    const c = checker();
    if (Number(room_id) === a.room_id) c.fail('room_id', 'The patient is already in this room. Choose a different room.');
    else assertRoomAssignable(db, room_id, c);
    const when = parseDate(transferred_at || new Date());
    if (!when) c.fail('transferred_at', 'Enter a valid transfer date and time.');
    else if (when < parseDate(a.admitted_at)) c.fail('transferred_at', `Transfer cannot be before admission (${fmtDateTime(a.admitted_at)}).`);
    else if (when.getTime() > Date.now() + SKEW_MS) c.fail('transferred_at', 'Transfer time cannot be in the future.');
    c.throwIfInvalid();
    const stamp = toLocalISO(when);
    const oldRoom = db.rooms.find((r) => r.room_id === a.room_id);
    await repos.admissions.update(id, { admission_status: ADMISSION_STATUS.TRANSFERRED, discharged_at: stamp });
    const next = await repos.admissions.create({
      patient_id: a.patient_id, room_id: Number(room_id), admitted_at: stamp, discharged_at: null, admitting_doctor_id: a.admitting_doctor_id,
      admission_reason: a.admission_reason + (trim(note) ? ` (Transferred from Room ${oldRoom?.room_number}: ${trim(note)})` : ''), admission_status: ADMISSION_STATUS.ADMITTED,
    });
    return { from: id, to: next.admission_id };
  },
};
