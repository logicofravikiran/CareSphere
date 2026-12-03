// Chronological event stream generated purely from stored records.
// Used by the patient timeline (filtered to one patient) and the dashboard activity feed (all patients).
import { APPT_STATUS, ADMISSION_STATUS, BILL_STATUS } from './constants';
import { fmtDateTime, fmtDate, idLabel, money, parseDate, toLocalISO } from './format';

/**
 * @param {ReturnType<import('./selectors').buildLookup>} L
 * @param {{patientId?: number, limit?: number, now?: Date}} opts
 * @returns {Array<{id:string, at:string, type:string, title:string, detail:string, patientId:number, to:string}>}
 */
export function buildEvents(L, { patientId = null, limit = null, now = new Date() } = {}) {
  const nowIso = toLocalISO(now);
  const events = [];
  const mine = (pid) => patientId == null || pid === patientId;
  const push = (e) => { if (mine(e.patientId) && e.at && String(e.at) <= nowIso) events.push(e); };

  L.db.patients.forEach((p) => push({
    id: `reg-${p.patient_id}`, at: p.registered_at, type: 'registration', patientId: p.patient_id,
    title: 'Patient registered', detail: `${L.patientName(p.patient_id)} joined CareSphere`, to: `/patients/${p.patient_id}`,
  }));

  L.db.appointments.forEach((a) => {
    const doc = L.doctorName(a.doctor_id);
    push({ id: `apt-b-${a.appointment_id}`, at: a.created_at, type: 'appointment_booked', patientId: a.patient_id, title: 'Appointment booked', detail: `${doc} on ${fmtDateTime(a.appointment_at)}`, to: `/appointments?open=${a.appointment_id}` });
    if (a.status === APPT_STATUS.COMPLETED) push({ id: `apt-c-${a.appointment_id}`, at: a.appointment_at, type: 'appointment_completed', patientId: a.patient_id, title: 'Appointment completed', detail: `${doc}${a.reason ? ` · ${a.reason}` : ''}`, to: `/appointments?open=${a.appointment_id}` });
    if (a.status === APPT_STATUS.CANCELLED) push({ id: `apt-x-${a.appointment_id}`, at: a.appointment_at, type: 'appointment_cancelled', patientId: a.patient_id, title: 'Appointment cancelled', detail: `${doc} · was ${fmtDateTime(a.appointment_at)}`, to: `/appointments?open=${a.appointment_id}` });
    if (a.status === APPT_STATUS.NO_SHOW) push({ id: `apt-n-${a.appointment_id}`, at: a.appointment_at, type: 'appointment_noshow', patientId: a.patient_id, title: 'Missed appointment (no-show)', detail: `${doc} · ${fmtDateTime(a.appointment_at)}`, to: `/appointments?open=${a.appointment_id}` });
  });

  L.db.medicalRecords.forEach((r) => {
    const appt = L.appointment.get(r.appointment_id); if (!appt) return;
    push({ id: `rec-${r.record_id}`, at: r.recorded_at, type: 'record', patientId: appt.patient_id, title: 'Medical record created', detail: `${r.diagnosis} · ${L.doctorName(appt.doctor_id)}`, to: `/medical-records/${r.record_id}` });
  });

  L.db.prescriptions.forEach((rx) => {
    const ctx = L.rxCtx(rx); if (!ctx.patient) return;
    push({ id: `rx-${rx.prescription_id}`, at: rx.prescribed_at, type: 'prescription', patientId: ctx.patient.patient_id, title: 'Prescription issued', detail: `${idLabel('prescriptions', rx.prescription_id)} · ${ctx.items.length} medicine${ctx.items.length === 1 ? '' : 's'}`, to: `/prescriptions/${rx.prescription_id}` });
  });

  L.db.admissions.forEach((a) => {
    const ctx = L.admissionCtx(a);
    const room = L.roomLabel(a.room_id);
    const link = `/admissions/${a.admission_id}`;
    if (ctx.previous) {
      push({ id: `adm-t-${a.admission_id}`, at: a.admitted_at, type: 'transfer', patientId: a.patient_id, title: 'Room transfer', detail: `${L.roomLabel(ctx.previous.room_id)} → ${room}`, to: link });
    } else {
      push({ id: `adm-${a.admission_id}`, at: a.admitted_at, type: 'admission', patientId: a.patient_id, title: 'Admitted', detail: `${room} · ${a.admission_reason}`, to: link });
    }
    if (a.admission_status === ADMISSION_STATUS.DISCHARGED && a.discharged_at) {
      push({ id: `adm-d-${a.admission_id}`, at: a.discharged_at, type: 'discharge', patientId: a.patient_id, title: 'Discharged', detail: `From ${room}`, to: link });
    }
  });

  L.db.bills.forEach((b) => {
    push({ id: `bill-${b.bill_id}`, at: b.issued_at, type: 'bill', patientId: b.patient_id, title: b.bill_status === BILL_STATUS.VOID ? 'Bill issued (later voided)' : 'Bill issued', detail: `${idLabel('bills', b.bill_id)} · ${money(b.total_amount)} · due ${fmtDate(b.due_at)}`, to: `/billing/${b.bill_id}` });
  });

  L.db.payments.forEach((p) => {
    const bill = L.bill.get(p.bill_id); if (!bill) return;
    push({ id: `pay-${p.payment_id}`, at: p.paid_at, type: 'payment', patientId: bill.patient_id, title: 'Payment received', detail: `${money(p.amount)} via ${p.payment_method} · ${idLabel('bills', p.bill_id)}`, to: `/payments?open=${p.payment_id}` });
  });

  events.sort((a, b) => String(b.at).localeCompare(String(a.at)) || String(b.id).localeCompare(String(a.id)));
  return limit ? events.slice(0, limit) : events;
}

export const sortKey = (iso) => parseDate(iso)?.getTime() ?? 0;
