// Departments, doctors and patients: validation + business rules.
import { repos, snapshot } from '../repositories';
import { checker, reject, isBlank } from '../../utils/validators';
import { departmentDescendants, doctorDescendants } from '../../utils/selectors';
import { GENDERS } from '../../utils/constants';
import { parseDate, toLocalISO, fullName, idLabel, plural } from '../../utils/format';

const numOrNull = (v) => (v === '' || v == null ? null : Number(v));
const trim = (v) => (v == null ? '' : String(v).trim());
const lc = (v) => trim(v).toLowerCase();

/* ------------------------------ departments ------------------------------ */
export const departments = {
  async save(input, id = null) {
    const db = await snapshot();
    const c = checker();
    const name = trim(input.department_name);
    const parent = numOrNull(input.parent_department_id);
    c.required('department_name', name, 'Department name');
    if (name && db.departments.some((d) => d.department_id !== id && lc(d.department_name) === lc(name))) c.fail('department_name', 'A department with this name already exists.');
    c.phone('phone', input.phone);
    if (parent != null) {
      if (!db.departments.some((d) => d.department_id === parent)) c.fail('parent_department_id', 'Parent department does not exist.');
      else if (id != null && (parent === id || departmentDescendants(db.departments, id).has(parent))) c.fail('parent_department_id', 'A department cannot be its own parent or sit under its own sub-department.');
    }
    c.throwIfInvalid();
    const row = { department_name: name, phone: trim(input.phone) || null, parent_department_id: parent, is_active: !!input.is_active };
    return id == null ? repos.departments.create(row) : repos.departments.update(id, row);
  },

  async remove(id) {
    const db = await snapshot();
    const docs = db.doctors.filter((d) => d.department_id === id).length;
    const rooms = db.rooms.filter((r) => r.department_id === id).length;
    const kids = db.departments.filter((d) => d.parent_department_id === id).length;
    if (docs || rooms || kids) {
      const parts = [docs && plural(docs, 'doctor'), rooms && plural(rooms, 'room'), kids && plural(kids, 'sub-department')].filter(Boolean).join(', ');
      reject(`This department can't be deleted because it still has ${parts}. Reassign them first, or mark the department inactive instead.`);
    }
    await repos.departments.remove(id);
  },
};

/* --------------------------------- doctors -------------------------------- */
export const doctors = {
  async save(input, id = null) {
    const db = await snapshot();
    const c = checker();
    const dept = numOrNull(input.department_id);
    const boss = numOrNull(input.reports_to_doctor_id);
    c.required('first_name', trim(input.first_name), 'First name');
    c.required('last_name', trim(input.last_name), 'Last name');
    c.required('speciality', trim(input.speciality), 'Specialty');
    c.required('email', trim(input.email), 'Email').email('email', input.email);
    if (!isBlank(input.email) && db.doctors.some((d) => d.doctor_id !== id && lc(d.email) === lc(input.email))) c.fail('email', 'Another doctor already uses this email address.');
    c.required('department_id', input.department_id, 'Department');
    const existing = id != null ? db.doctors.find((d) => d.doctor_id === id) : null;
    if (dept != null) {
      const d = db.departments.find((x) => x.department_id === dept);
      if (!d) c.fail('department_id', 'Selected department does not exist.');
      else if (!d.is_active && (!existing || existing.department_id !== dept)) c.fail('department_id', 'This department is inactive. Choose an active department.');
    }
    c.required('hire_date', input.hire_date, 'Hire date').date('hire_date', input.hire_date, 'Hire date');
    if (!isBlank(input.hire_date) && c.valid && parseDate(input.hire_date) > new Date()) c.fail('hire_date', 'Hire date cannot be in the future.');
    c.required('consultation_fee', input.consultation_fee, 'Consultation fee');
    if (!isBlank(input.consultation_fee)) c.number('consultation_fee', input.consultation_fee, 'Consultation fee', { min: 0, max: 100000 });
    if (boss != null) {
      if (!db.doctors.some((d) => d.doctor_id === boss)) c.fail('reports_to_doctor_id', 'Reporting doctor does not exist.');
      else if (id != null && (boss === id || doctorDescendants(db.doctors, id).has(boss))) c.fail('reports_to_doctor_id', 'A doctor cannot report to themselves or to someone who reports to them.');
    }
    c.throwIfInvalid();
    const row = {
      department_id: dept, reports_to_doctor_id: boss, first_name: trim(input.first_name), last_name: trim(input.last_name),
      speciality: trim(input.speciality), email: trim(input.email), hire_date: input.hire_date, consultation_fee: Number(input.consultation_fee), is_active: !!input.is_active,
    };
    return id == null ? repos.doctors.create(row) : repos.doctors.update(id, row);
  },

  async remove(id) {
    const db = await snapshot();
    const appts = db.appointments.filter((a) => a.doctor_id === id).length;
    const adms = db.admissions.filter((a) => a.admitting_doctor_id === id).length;
    const reports = db.doctors.filter((d) => d.reports_to_doctor_id === id).length;
    if (appts || adms || reports) {
      const parts = [appts && plural(appts, 'appointment'), adms && plural(adms, 'admission'), reports && plural(reports, 'direct report')].filter(Boolean).join(', ');
      reject(`This doctor can't be deleted because they are linked to ${parts}. Mark the doctor inactive to stop new bookings instead.`);
    }
    await repos.doctors.remove(id);
  },
};

/* -------------------------------- patients -------------------------------- */
export const patients = {
  async save(input, id = null) {
    const db = await snapshot();
    const c = checker();
    c.required('first_name', trim(input.first_name), 'First name');
    c.required('last_name', trim(input.last_name), 'Last name');
    c.required('date_of_birth', input.date_of_birth, 'Date of birth').date('date_of_birth', input.date_of_birth, 'Date of birth');
    if (!isBlank(input.date_of_birth) && !c.errors.date_of_birth) {
      const dob = parseDate(input.date_of_birth);
      if (dob > new Date()) c.fail('date_of_birth', 'Date of birth cannot be in the future.');
      else if (dob.getFullYear() < 1900) c.fail('date_of_birth', 'Date of birth is not plausible.');
    }
    c.oneOf('gender', input.gender, GENDERS, 'Gender');
    c.required('phone', trim(input.phone), 'Phone').phone('phone', input.phone);
    c.email('email', input.email);
    c.required('city', trim(input.city), 'City');
    c.required('emergency_contact', trim(input.emergency_contact), 'Emergency contact');
    if (!c.errors.emergency_contact && trim(input.emergency_contact).length < 5) c.fail('emergency_contact', 'Include the contact\'s name and phone number.');
    if (!c.errors.first_name && !c.errors.last_name && !c.errors.date_of_birth) {
      const dup = db.patients.find((p) => p.patient_id !== id && lc(p.first_name) === lc(input.first_name) && lc(p.last_name) === lc(input.last_name) && p.date_of_birth === input.date_of_birth);
      if (dup) c.fail('first_name', `A patient with the same name and date of birth already exists (${idLabel('patients', dup.patient_id)}).`);
    }
    c.throwIfInvalid();
    const row = {
      first_name: trim(input.first_name), last_name: trim(input.last_name), date_of_birth: input.date_of_birth, gender: input.gender,
      phone: trim(input.phone), email: trim(input.email) || null, city: trim(input.city), emergency_contact: trim(input.emergency_contact),
    };
    if (id == null) return repos.patients.create({ ...row, registered_at: toLocalISO(new Date()) });
    return repos.patients.update(id, row);
  },

  async remove(id) {
    const db = await snapshot();
    const p = db.patients.find((x) => x.patient_id === id);
    const appts = db.appointments.filter((a) => a.patient_id === id).length;
    const adms = db.admissions.filter((a) => a.patient_id === id).length;
    const bills = db.bills.filter((b) => b.patient_id === id).length;
    if (appts || adms || bills) {
      const parts = [appts && plural(appts, 'appointment'), adms && plural(adms, 'admission'), bills && plural(bills, 'bill')].filter(Boolean).join(', ');
      reject(`${p ? fullName(p) : 'This patient'} can't be deleted because the hospital record includes ${parts}. Clinical and financial history must be retained.`);
    }
    await repos.patients.remove(id);
  },
};
