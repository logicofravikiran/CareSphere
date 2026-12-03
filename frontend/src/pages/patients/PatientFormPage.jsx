import { useEffect } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { Save } from 'lucide-react';
import PageHeader from '../../components/common/PageHeader';
import { Section, NotFoundCard } from '../../components/common/Layout';
import { TextField, SelectField, FormError } from '../../components/common/Fields';
import { useData } from '../../context/DataContext';
import { useToast } from '../../context/ToastContext';
import { useForm } from '../../hooks/useForm';
import { useUnsavedGuard } from '../../hooks/useUnsavedGuard';
import { useCrumb } from '../../context/BreadcrumbContext';
import { GENDERS } from '../../utils/constants';
import { fullName, toDateStr } from '../../utils/format';

const EMPTY = { first_name: '', last_name: '', date_of_birth: '', gender: '', phone: '', email: '', city: '', emergency_contact: '' };

export default function PatientFormPage() {
  const { id } = useParams();
  const editing = id != null;
  const { L, actions } = useData();
  const toast = useToast();
  const navigate = useNavigate();
  const patient = editing ? L.patient.get(Number(id)) : null;
  const form = useForm(EMPTY);
  useCrumb(editing ? 'Edit' : 'Register');
  useUnsavedGuard(() => form.isDirty());
  useEffect(() => { if (patient) form.reset({ ...EMPTY, ...patient, email: patient.email || '' }); /* eslint-disable-next-line react-hooks/exhaustive-deps */ }, [patient?.patient_id]);

  if (editing && !patient) return <NotFoundCard what="Patient" backTo="/patients" backLabel="Back to patients" />;

  const save = form.submit(async (v) => {
    const saved = await actions.patients.save(v, editing ? Number(id) : null);
    form.markClean();
    toast.success(editing ? `${fullName(saved)} was updated.` : `${fullName(saved)} was registered.`);
    navigate(`/patients/${saved.patient_id}`);
  });

  return (
    <>
      <PageHeader title={editing ? `Edit ${fullName(patient)}` : 'Register patient'} subtitle={editing ? 'Update demographic and contact details.' : 'Create a new patient record. They will appear in the directory immediately.'} />
      <form onSubmit={save} noValidate className="max-w-3xl space-y-5">
        <FormError message={form.formError} />
        <Section title="Personal details">
          <div className="grid gap-4 sm:grid-cols-2">
            <TextField label="First name" required autoComplete="off" {...form.bind('first_name')} />
            <TextField label="Last name" required autoComplete="off" {...form.bind('last_name')} />
            <TextField label="Date of birth" type="date" required max={toDateStr(new Date())} hint="Age is calculated automatically." {...form.bind('date_of_birth')} />
            <SelectField label="Gender" required placeholder="Select gender" options={GENDERS} {...form.bind('gender')} />
          </div>
        </Section>
        <Section title="Contact & emergency">
          <div className="grid gap-4 sm:grid-cols-2">
            <TextField label="Phone" type="tel" required placeholder="+91 98765 43210" {...form.bind('phone')} />
            <TextField label="Email" type="email" placeholder="name@example.com" {...form.bind('email')} />
            <TextField label="City" required {...form.bind('city')} />
            <TextField label="Emergency contact" required placeholder="Name (relation), phone" hint="Who should we call in an emergency?" {...form.bind('emergency_contact')} />
          </div>
        </Section>
        <div className="flex flex-wrap justify-end gap-2">
          <Link to={editing ? `/patients/${id}` : '/patients'} className="btn btn-secondary">Cancel</Link>
          <button type="submit" className="btn btn-primary" disabled={form.saving}><Save className="h-4 w-4" aria-hidden="true" />{form.saving ? 'Saving…' : editing ? 'Save changes' : 'Register patient'}</button>
        </div>
      </form>
    </>
  );
}
