import FormDrawer from '../components/common/FormDrawer';
import { TextField, SelectField, ToggleField } from '../components/common/Fields';
import { useData } from '../context/DataContext';
import { useToast } from '../context/ToastContext';
import { useForm } from '../hooks/useForm';
import { doctorDescendants } from '../utils/selectors';
import { doctorName, idLabel, toDateStr } from '../utils/format';

export default function DoctorDrawer({ doctor, onClose }) {
  const { db, actions } = useData();
  const toast = useToast();
  const form = useForm({
    first_name: doctor?.first_name || '', last_name: doctor?.last_name || '', speciality: doctor?.speciality || '', email: doctor?.email || '',
    department_id: doctor?.department_id ?? '', reports_to_doctor_id: doctor?.reports_to_doctor_id ?? '', hire_date: doctor?.hire_date || '',
    consultation_fee: doctor?.consultation_fee ?? '', is_active: doctor ? doctor.is_active : true,
  });
  const depts = db.departments.filter((d) => d.is_active || d.department_id === doctor?.department_id).map((d) => ({ value: d.department_id, label: d.department_name }));
  const blocked = doctor ? new Set([doctor.doctor_id, ...doctorDescendants(db.doctors, doctor.doctor_id)]) : new Set();
  const bosses = db.doctors.filter((d) => !blocked.has(d.doctor_id)).map((d) => ({ value: d.doctor_id, label: `${doctorName(d)} — ${d.speciality}` }));
  const save = async (v) => {
    const r = await actions.doctors.save(v, doctor?.doctor_id ?? null);
    form.markClean();
    toast.success(`${doctorName(r)} was ${doctor ? 'updated' : 'added'}.`);
    onClose(r);
  };
  return (
    <FormDrawer onClose={() => onClose()} title={doctor ? 'Edit doctor' : 'Add doctor'} subtitle={doctor ? idLabel('doctors', doctor.doctor_id) : 'Add a doctor to the directory'} form={form} onSave={save} submitLabel={doctor ? 'Save changes' : 'Add doctor'}>
      <div className="grid gap-4 sm:grid-cols-2">
        <TextField label="First name" required {...form.bind('first_name')} />
        <TextField label="Last name" required {...form.bind('last_name')} />
      </div>
      <TextField label="Specialty" required placeholder="e.g. Cardiology" {...form.bind('speciality')} />
      <TextField label="Email" type="email" required {...form.bind('email')} />
      <SelectField label="Department" required placeholder="Select department" options={depts} {...form.bind('department_id')} />
      <SelectField label="Reports to" placeholder="No reporting doctor" options={bosses} {...form.bind('reports_to_doctor_id')} />
      <div className="grid gap-4 sm:grid-cols-2">
        <TextField label="Hire date" type="date" required max={toDateStr(new Date())} {...form.bind('hire_date')} />
        <TextField label="Consultation fee (₹)" type="number" min="0" step="50" required {...form.bind('consultation_fee')} />
      </div>
      <ToggleField label="Active" hint="Inactive doctors can't receive new appointments or admissions." checked={form.values.is_active} onChange={(e) => form.set('is_active', e.target.checked)} />
    </FormDrawer>
  );
}
