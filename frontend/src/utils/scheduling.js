import { SCHEDULE, APPT_STATUS } from './constants';
import { toDateStr, parseDate, timeOf } from './format';

const pad = (n) => String(n).padStart(2, '0');

/** All bookable start times, e.g. ["08:00", "08:30", ... "19:30"]. */
export function timeSlots() {
  const out = [];
  for (let h = SCHEDULE.startHour; h < SCHEDULE.endHour; h++) {
    for (let m = 0; m < 60; m += SCHEDULE.slotMinutes) out.push(`${pad(h)}:${pad(m)}`);
  }
  return out;
}

export const slotLabel = (hhmm) => {
  const [h, m] = hhmm.split(':').map(Number);
  const d = new Date(2000, 0, 1, h, m);
  return d.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });
};

/** Times already taken by a doctor (Scheduled appointments) on a given YYYY-MM-DD date. */
export function busySlots(appointments, doctorId, date, excludeId = null) {
  const set = new Set();
  appointments.forEach((a) => {
    if (a.status !== APPT_STATUS.SCHEDULED || a.appointment_id === excludeId) return;
    if (Number(a.doctor_id) !== Number(doctorId)) return;
    const d = parseDate(a.appointment_at);
    if (d && toDateStr(d) === date) set.add(timeOf(a.appointment_at));
  });
  return set;
}

/** Times a patient already has booked on a given date (any doctor). */
export function patientBusySlots(appointments, patientId, date, excludeId = null) {
  const set = new Set();
  appointments.forEach((a) => {
    if (a.status !== APPT_STATUS.SCHEDULED || a.appointment_id === excludeId) return;
    if (Number(a.patient_id) !== Number(patientId)) return;
    const d = parseDate(a.appointment_at);
    if (d && toDateStr(d) === date) set.add(timeOf(a.appointment_at));
  });
  return set;
}
