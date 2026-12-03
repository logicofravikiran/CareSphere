import { useNavigate } from 'react-router-dom';
import { useData } from '../../context/DataContext';
import { useConfirm } from '../../context/ConfirmContext';
import { useRun } from '../../hooks/useRun';
import { fmtDateTime } from '../../utils/format';

/** Status workflows for an appointment, shared by cards, the calendar drawer and the list view. */
export function useAppointmentActions() {
  const { L, actions } = useData();
  const confirm = useConfirm();
  const run = useRun();
  const navigate = useNavigate();

  const complete = async (a) => {
    const r = await run(() => actions.appointments.setStatus(a.appointment_id, 'Completed'), { success: 'Appointment marked as completed.' });
    if (r.ok && await confirm({ title: 'Create the medical record now?', message: `Document the visit for ${L.patientName(a.patient_id)} while it is fresh. You can also do this later from Medical Records.`, confirmLabel: 'Create record', cancelLabel: 'Later' })) {
      navigate(`/medical-records/new?appointment=${a.appointment_id}`);
    }
    return r;
  };
  const noShow = async (a) => {
    if (await confirm({ title: 'Mark as no-show?', message: `${L.patientName(a.patient_id)} did not attend ${fmtDateTime(a.appointment_at)}. This cannot be undone.`, confirmLabel: 'Mark no-show', tone: 'danger' })) {
      return run(() => actions.appointments.setStatus(a.appointment_id, 'No_show'), { success: 'Appointment marked as no-show.' });
    }
    return { ok: false };
  };
  const cancel = async (a) => {
    if (await confirm({ title: 'Cancel this appointment?', message: `${L.patientName(a.patient_id)} with ${L.doctorName(a.doctor_id)} on ${fmtDateTime(a.appointment_at)} will be cancelled. The time slot becomes available again.`, confirmLabel: 'Cancel appointment', cancelLabel: 'Keep it', tone: 'danger' })) {
      return run(() => actions.appointments.setStatus(a.appointment_id, 'Cancelled'), { success: 'Appointment cancelled.' });
    }
    return { ok: false };
  };
  return { complete, noShow, cancel };
}
