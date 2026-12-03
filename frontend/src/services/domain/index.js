// Public domain API. UI code only ever calls these functions (through DataContext), never a provider.
import { departments, doctors, patients } from './directory';
import { appointments, medicalRecords, prescriptions } from './clinical';
import { rooms, admissions } from './operations';
import { bills, payments } from './finance';
import { resetData } from '../repositories';

export const domain = {
  departments, doctors, patients, appointments, medicalRecords, prescriptions, rooms, admissions, bills, payments,
  system: { resetDemoData: () => resetData() },
};
