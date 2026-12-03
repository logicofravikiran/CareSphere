import {
  LayoutDashboard, Users, Stethoscope, Building2, CalendarDays, ClipboardList, Pill,
  BedDouble, Hospital, Receipt, Wallet, Settings,
} from 'lucide-react';

export const NAV_GROUPS = [
  { label: 'Overview', items: [{ to: '/', label: 'Dashboard', icon: LayoutDashboard, end: true }] },
  {
    label: 'Clinical Management',
    items: [
      { to: '/patients', label: 'Patients', icon: Users },
      { to: '/doctors', label: 'Doctors', icon: Stethoscope },
      { to: '/departments', label: 'Departments', icon: Building2 },
      { to: '/appointments', label: 'Appointments', icon: CalendarDays },
      { to: '/medical-records', label: 'Medical Records', icon: ClipboardList },
      { to: '/prescriptions', label: 'Prescriptions', icon: Pill },
    ],
  },
  {
    label: 'Hospital Operations',
    items: [
      { to: '/rooms', label: 'Rooms', icon: BedDouble },
      { to: '/admissions', label: 'Admissions', icon: Hospital },
    ],
  },
  {
    label: 'Financial Management',
    items: [
      { to: '/billing', label: 'Billing', icon: Receipt },
      { to: '/payments', label: 'Payments', icon: Wallet },
    ],
  },
  { label: 'System', items: [{ to: '/settings', label: 'Settings', icon: Settings }] },
];

export const ROUTE_LABELS = {
  patients: 'Patients', doctors: 'Doctors', departments: 'Departments', appointments: 'Appointments',
  'medical-records': 'Medical Records', prescriptions: 'Prescriptions', rooms: 'Rooms', admissions: 'Admissions',
  billing: 'Billing', payments: 'Payments', settings: 'Settings', new: 'New', edit: 'Edit',
};
