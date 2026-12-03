import FullCalendar from '@fullcalendar/react';
import dayGridPlugin from '@fullcalendar/daygrid';
import timeGridPlugin from '@fullcalendar/timegrid';
import interactionPlugin from '@fullcalendar/interaction';
import { useMemo } from 'react';
import { useData } from '../../context/DataContext';
import { SCHEDULE } from '../../utils/constants';
import { toDateStr, parseDate } from '../../utils/format';

/** FullCalendar (day / week / month). Click an event for details; click a free day or slot to book. */
export default function AppointmentCalendar({ appointments, onOpen, onBook }) {
  const { L } = useData();
  const events = useMemo(() => appointments.map((a) => {
    const start = parseDate(a.appointment_at);
    return { id: String(a.appointment_id), title: `${L.patientName(a.patient_id)} · ${L.doctorName(a.doctor_id)}`, start, end: new Date(start.getTime() + SCHEDULE.slotMinutes * 60000), classNames: [`status-${a.status}`], extendedProps: { a } };
  }), [appointments, L]);
  const pad = (n) => String(n).padStart(2, '0');
  return (
    <div className="card p-3 sm:p-4">
      <FullCalendar plugins={[dayGridPlugin, timeGridPlugin, interactionPlugin]} initialView="timeGridWeek" height="auto" contentHeight={640} nowIndicator
        headerToolbar={{ left: 'prev,next today', center: 'title', right: 'dayGridMonth,timeGridWeek,timeGridDay' }}
        buttonText={{ today: 'Today', month: 'Month', week: 'Week', day: 'Day' }}
        slotMinTime={`${pad(SCHEDULE.startHour)}:00:00`} slotMaxTime={`${pad(SCHEDULE.endHour)}:00:00`} slotDuration="00:30:00" allDaySlot={false} dayMaxEvents={3} firstDay={1}
        events={events} eventClick={(i) => onOpen(i.event.extendedProps.a)} eventTimeFormat={{ hour: 'numeric', minute: '2-digit', meridiem: 'short' }}
        dateClick={(i) => {
          const d = i.date; const date = toDateStr(d);
          if (date < toDateStr(new Date())) return;
          onBook({ date, time: i.view.type === 'dayGridMonth' ? '' : `${pad(d.getHours())}:${pad(d.getMinutes())}` });
        }} />
      <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted" aria-label="Calendar legend">
        {[['Scheduled', 'bg-brand'], ['Completed', 'bg-emerald-600'], ['No show', 'bg-amber-600'], ['Cancelled', 'bg-slate-500']].map(([l, c]) => <span key={l} className="inline-flex items-center gap-1.5"><span className={`h-2.5 w-2.5 rounded-sm ${c}`} aria-hidden="true" />{l}</span>)}
        <span className="ml-auto">Click a free slot to book.</span>
      </div>
    </div>
  );
}
