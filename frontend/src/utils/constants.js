// Shared enumerations and entity metadata. Values mirror the existing Oracle schema.

//currently now all APIs are ready hence commented this
export const COLLECTIONS = [
  'departments', 'doctors', 'patients', 'appointments', 'medicalRecords',
  'prescriptions', 'prescriptionItems', 'rooms', 'admissions', 'bills', 'payments',
];

// export const COLLECTIONS = [
//   "departments",
//   "doctors",
//   "patients",
//   "rooms",
//   "appointments",
// ];

/** idField: primary key column. prefix: human-friendly display prefix (e.g. PAT-0007). */
export const ENTITY = {
  departments: { idField: 'department_id', prefix: 'DEP' },
  doctors: { idField: 'doctor_id', prefix: 'DOC' },
  patients: { idField: 'patient_id', prefix: 'PAT' },
  appointments: { idField: 'appointment_id', prefix: 'APT' },
  medicalRecords: { idField: 'record_id', prefix: 'REC' },
  prescriptions: { idField: 'prescription_id', prefix: 'RX' },
  prescriptionItems: { idField: null, prefix: 'RXI' }, // composite key (prescription_id, item_no)
  rooms: { idField: 'room_id', prefix: 'RM' },
  admissions: { idField: 'admission_id', prefix: 'ADM' },
  bills: { idField: 'bill_id', prefix: 'BILL' },
  payments: { idField: 'payment_id', prefix: 'PAY' },
};

export const APPT_STATUS = { SCHEDULED: 'Scheduled', COMPLETED: 'Completed', CANCELLED: 'Cancelled', NO_SHOW: 'No_show' };
export const APPT_STATUSES = Object.values(APPT_STATUS);
export const APPT_LABEL = { Scheduled: 'Scheduled', Completed: 'Completed', Cancelled: 'Cancelled', No_show: 'No show' };

export const ROOM_STATUS = { AVAILABLE: 'AVAILABLE', MAINTENANCE: 'MAINTENANCE' };
/** UI-only status: a room is OCCUPIED when an active admission uses it (never stored). */
export const ROOM_DISPLAY = { AVAILABLE: 'AVAILABLE', OCCUPIED: 'OCCUPIED', MAINTENANCE: 'MAINTENANCE' };
export const ROOM_TYPES = ['General Ward', 'Semi-Private', 'Private', 'Deluxe', 'ICU'];

export const ADMISSION_STATUS = { ADMITTED: 'ADMITTED', DISCHARGED: 'DISCHARGED', TRANSFERRED: 'TRANSFERRED' };
export const BILL_STATUS = { OPEN: 'OPEN', PART_PAID: 'PART_PAID', PAID: 'PAID', VOID: 'VOID' };
export const BILL_LABEL = { OPEN: 'Open', PART_PAID: 'Part paid', PAID: 'Paid', VOID: 'Void' };
export const PAYMENT_METHODS = ['CASH', 'UPI', 'CARD', 'TRANSFER'];
export const GENDERS = ['Male', 'Female', 'Other'];

/** Appointment scheduling rules (clinic hours, 30 minute slots). */
export const SCHEDULE = { startHour: 8, endHour: 20, slotMinutes: 30, maxDaysAhead: 365 };

/**
 * The legacy database may contain inconsistent spellings of the availability value
 * (e.g. "AVAILABLE" vs "AVALIABLE" or mixed case). Normalise on read, never on trust.
 */
export function normalizeRoomStatus(value) {
  const v = String(value ?? '').trim().toUpperCase();
  if (v.startsWith('MAINT')) return ROOM_STATUS.MAINTENANCE;
  if (v.startsWith('AVA') || v.startsWith('AVI') || v === 'AVAILABLE') return ROOM_STATUS.AVAILABLE;
  return ROOM_STATUS.AVAILABLE;
}
