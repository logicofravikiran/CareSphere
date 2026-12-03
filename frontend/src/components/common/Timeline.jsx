import { Link } from 'react-router-dom';
import { UserPlus, CalendarPlus, CalendarCheck, CalendarX, ClipboardList, Pill, Hospital, ArrowRightLeft, LogOut, Receipt, Wallet, UserX } from 'lucide-react';
import { fmtDateTime } from '../../utils/format';

const STYLE = {
  registration: [UserPlus, 'brand'], appointment_booked: [CalendarPlus, 'info'], appointment_completed: [CalendarCheck, 'success'], appointment_cancelled: [CalendarX, 'neutral'],
  appointment_noshow: [UserX, 'warning'], record: [ClipboardList, 'brand'], prescription: [Pill, 'violet'], admission: [Hospital, 'danger'], transfer: [ArrowRightLeft, 'violet'],
  discharge: [LogOut, 'success'], bill: [Receipt, 'warning'], payment: [Wallet, 'success'],
};

/** Vertical chronological timeline. `events` come from utils/timeline.buildEvents (real stored data). */
export default function Timeline({ events, showPatient = null }) {
  return (
    <ol className="relative space-y-0">
      {events.map((e, i) => {
        const [Icon, tone] = STYLE[e.type] || STYLE.registration;
        return (
          <li key={e.id} className="relative flex gap-4 pb-6 last:pb-0">
            {i < events.length - 1 && <span aria-hidden="true" className="absolute left-[17px] top-9 h-[calc(100%-2.25rem)] w-px bg-line" />}
            <span className={`relative z-10 flex h-9 w-9 shrink-0 items-center justify-center rounded-full ring-1 ring-inset tone-${tone}`}><Icon className="h-4 w-4" aria-hidden="true" /></span>
            <div className="min-w-0 flex-1 pt-0.5">
              <div className="flex flex-wrap items-baseline justify-between gap-x-3">
                <Link to={e.to} className="text-sm font-semibold text-ink hover:underline">{e.title}</Link>
                <time dateTime={e.at} className="text-xs text-muted">{fmtDateTime(e.at)}</time>
              </div>
              <p className="mt-0.5 text-sm text-muted">{showPatient ? `${showPatient(e.patientId)} · ` : ''}{e.detail}</p>
            </div>
          </li>
        );
      })}
    </ol>
  );
}
