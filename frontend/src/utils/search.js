// Global search across entities. Returns groups; each result carries the route of its detail page.
import { idLabel, fullName, doctorName, fmtDateTime, fmtDate, money } from './format';
import { APPT_LABEL } from './constants';

const norm = (s) => String(s ?? '').toLowerCase();
const hit = (needle, ...fields) => fields.some((f) => norm(f).includes(needle));

export function globalSearch(L, query, perGroup = 5) {
  const needle = norm(query).trim();
  if (needle.length < 1) return [];
  const { db } = L;
  const groups = [];
  const add = (key, label, items) => { if (items.length) groups.push({ key, label, items: items.slice(0, perGroup) }); };

  add('patients', 'Patients', db.patients
    .filter((p) => hit(needle, fullName(p), idLabel('patients', p.patient_id), p.patient_id === Number(needle) ? needle : '', p.phone, p.email))
    .map((p) => ({ id: p.patient_id, title: fullName(p), subtitle: `${idLabel('patients', p.patient_id)} · ${p.phone}`, to: `/patients/${p.patient_id}` })));

  add('doctors', 'Doctors', db.doctors
    .filter((d) => hit(needle, doctorName(d), idLabel('doctors', d.doctor_id), d.speciality, d.email))
    .map((d) => ({ id: d.doctor_id, title: doctorName(d), subtitle: `${d.speciality} · ${L.deptName(d.department_id)}`, to: `/doctors/${d.doctor_id}` })));

  add('departments', 'Departments', db.departments
    .filter((d) => hit(needle, d.department_name, idLabel('departments', d.department_id)))
    .map((d) => ({ id: d.department_id, title: d.department_name, subtitle: idLabel('departments', d.department_id), to: `/departments/${d.department_id}` })));

  add('appointments', 'Appointments', db.appointments
    .filter((a) => hit(needle, idLabel('appointments', a.appointment_id), L.patientName(a.patient_id), L.doctorName(a.doctor_id), a.status, APPT_LABEL[a.status], a.reason))
    .sort((a, b) => String(b.appointment_at).localeCompare(String(a.appointment_at)))
    .map((a) => ({ id: a.appointment_id, title: `${L.patientName(a.patient_id)} with ${L.doctorName(a.doctor_id)}`, subtitle: `${fmtDateTime(a.appointment_at)} · ${APPT_LABEL[a.status]}`, to: `/appointments?open=${a.appointment_id}` })));

  add('admissions', 'Admissions', db.admissions
    .filter((a) => hit(needle, idLabel('admissions', a.admission_id), L.patientName(a.patient_id), L.roomLabel(a.room_id), a.admission_reason, a.admission_status))
    .map((a) => ({ id: a.admission_id, title: `${L.patientName(a.patient_id)} · ${L.roomLabel(a.room_id)}`, subtitle: `${idLabel('admissions', a.admission_id)} · ${a.admission_status} · ${fmtDate(a.admitted_at)}`, to: `/admissions/${a.admission_id}` })));

  add('bills', 'Bills', db.bills
    .filter((b) => hit(needle, idLabel('bills', b.bill_id), L.patientName(b.patient_id), b.bill_id === Number(needle) ? needle : ''))
    .map((b) => ({ id: b.bill_id, title: `${idLabel('bills', b.bill_id)} · ${L.patientName(b.patient_id)}`, subtitle: `${money(b.total_amount)} · ${L.billInfo(b).status.replace('_', ' ')}`, to: `/billing/${b.bill_id}` })));

  add('prescriptions', 'Prescriptions', db.prescriptions
    .filter((rx) => {
      const ctx = L.rxCtx(rx);
      return hit(needle, idLabel('prescriptions', rx.prescription_id), ctx.patient ? fullName(ctx.patient) : '', ...ctx.items.map((i) => i.medicine_name));
    })
    .map((rx) => { const ctx = L.rxCtx(rx); return { id: rx.prescription_id, title: `${idLabel('prescriptions', rx.prescription_id)} · ${ctx.patient ? fullName(ctx.patient) : 'Unknown'}`, subtitle: ctx.items.map((i) => i.medicine_name).join(', '), to: `/prescriptions/${rx.prescription_id}` }; }));

  return groups;
}
