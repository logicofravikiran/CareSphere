import { lazy } from 'react';
import { createBrowserRouter } from 'react-router-dom';
import AppShell from '../components/layout/AppShell';
import { ErrorState } from '../components/common/States';

const page = (loader) => lazy(loader);
const Dashboard = page(() => import('../pages/dashboard/DashboardPage'));
const Patients = page(() => import('../pages/patients/PatientsPage'));
const PatientForm = page(() => import('../pages/patients/PatientFormPage'));
const PatientProfile = page(() => import('../pages/patients/PatientProfilePage'));
const Doctors = page(() => import('../pages/doctors/DoctorsPage'));
const DoctorDetail = page(() => import('../pages/doctors/DoctorDetailPage'));
const Departments = page(() => import('../pages/departments/DepartmentsPage'));
const Appointments = page(() => import('../pages/appointments/AppointmentsPage'));
const Records = page(() => import('../pages/medical-records/MedicalRecordsPage'));
const RecordForm = page(() => import('../pages/medical-records/MedicalRecordFormPage'));
const RecordDetail = page(() => import('../pages/medical-records/MedicalRecordDetailPage'));
const Prescriptions = page(() => import('../pages/prescriptions/PrescriptionsPage'));
const PrescriptionForm = page(() => import('../pages/prescriptions/PrescriptionFormPage'));
const PrescriptionDetail = page(() => import('../pages/prescriptions/PrescriptionDetailPage'));
const Rooms = page(() => import('../pages/rooms/RoomsPage'));
const Admissions = page(() => import('../pages/admissions/AdmissionsPage'));
const AdmissionForm = page(() => import('../pages/admissions/AdmissionFormPage'));
const AdmissionDetail = page(() => import('../pages/admissions/AdmissionDetailPage'));
const Billing = page(() => import('../pages/billing/BillingPage'));
const BillForm = page(() => import('../pages/billing/BillFormPage'));
const BillDetail = page(() => import('../pages/billing/BillDetailPage'));
const Payments = page(() => import('../pages/payments/PaymentsPage'));
const Settings = page(() => import('../pages/settings/SettingsPage'));
const NotFound = page(() => import('../pages/NotFoundPage'));

const boundary = <ErrorState title="This page hit an unexpected error" message="Try reloading. Your saved data is unaffected." onRetry={() => window.location.reload()} />;

export const router = createBrowserRouter([
  {
    path: '/', element: <AppShell />, errorElement: boundary,
    children: [
      { index: true, element: <Dashboard /> },
      { path: 'patients', element: <Patients /> },
      { path: 'patients/new', element: <PatientForm /> },
      { path: 'patients/:id', element: <PatientProfile /> },
      { path: 'patients/:id/edit', element: <PatientForm /> },
      { path: 'doctors', element: <Doctors /> },
      { path: 'doctors/:id', element: <DoctorDetail /> },
      { path: 'departments', element: <Departments /> },
      { path: 'departments/:id', element: <Departments /> },
      { path: 'appointments', element: <Appointments /> },
      { path: 'medical-records', element: <Records /> },
      { path: 'medical-records/new', element: <RecordForm /> },
      { path: 'medical-records/:id', element: <RecordDetail /> },
      { path: 'medical-records/:id/edit', element: <RecordForm /> },
      { path: 'prescriptions', element: <Prescriptions /> },
      { path: 'prescriptions/new', element: <PrescriptionForm /> },
      { path: 'prescriptions/:id', element: <PrescriptionDetail /> },
      { path: 'prescriptions/:id/edit', element: <PrescriptionForm /> },
      { path: 'rooms', element: <Rooms /> },
      { path: 'admissions', element: <Admissions /> },
      { path: 'admissions/new', element: <AdmissionForm /> },
      { path: 'admissions/:id', element: <AdmissionDetail /> },
      { path: 'billing', element: <Billing /> },
      { path: 'billing/new', element: <BillForm /> },
      { path: 'billing/:id', element: <BillDetail /> },
      { path: 'billing/:id/edit', element: <BillForm /> },
      { path: 'payments', element: <Payments /> },
      { path: 'settings', element: <Settings /> },
      { path: '*', element: <NotFound /> },
    ],
  },
], { basename: import.meta.env.BASE_URL.replace(/\/$/, '') || undefined });
