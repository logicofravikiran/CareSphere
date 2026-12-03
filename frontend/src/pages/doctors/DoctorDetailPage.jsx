import { useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import {
  Mail,
  Building2,
  CalendarDays,
  Wallet,
  Pencil,
  CalendarPlus,
  Trash2,
} from "lucide-react";
import Avatar from "../../components/common/Avatar";
import { StatusBadge } from "../../components/common/Badges";
import {
  Section,
  DetailGrid,
  NotFoundCard,
} from "../../components/common/Layout";
import StatCard from "../../components/common/StatCard";
import { FilterSelect } from "../../components/common/Controls";
import DoctorDrawer from "../../features/DoctorDrawer";
import { useData } from "../../context/DataContext";
import { useConfirm } from "../../context/ConfirmContext";
import { useRun } from "../../hooks/useRun";
import { useCrumb } from "../../context/BreadcrumbContext";
import { APPT_STATUSES, APPT_LABEL } from "../../utils/constants";
import {
  doctorName,
  fmtDate,
  fmtDateTime,
  idLabel,
  money,
} from "../../utils/format";

export default function DoctorDetailPage() {
  const { id } = useParams();
  const { L, actions } = useData();
  const navigate = useNavigate();
  const confirm = useConfirm();
  const run = useRun();
  const [editing, setEditing] = useState(false);
  const [status, setStatus] = useState("");
  const d = L.doctor.get(Number(id));
  useCrumb(d ? doctorName(d) : null);
  if (!d)
    return (
      <NotFoundCard
        what="Doctor"
        backTo="/doctors"
        backLabel="Back to doctors"
      />
    );

  const dept = L.department.get(d.department_id);
  const boss = d.reports_to_doctor_id
    ? L.doctor.get(d.reports_to_doctor_id)
    : null;
  const reports = L.reportsByDoctor.get(d.doctor_id) || [];
  const all = [...(L.apptsByDoctor.get(d.doctor_id) || [])].sort((a, b) =>
    b.appointment_at.localeCompare(a.appointment_at),
  );
  const appts = status ? all.filter((a) => a.status === status) : all;
  const chain = [];
  for (
    let x = boss;
    x && chain.length < 6;
    x = x.reports_to_doctor_id ? L.doctor.get(x.reports_to_doctor_id) : null
  )
    chain.unshift(x);

  const remove = async () => {
    if (
      await confirm({
        title: `Delete ${doctorName(d)}?`,
        message:
          "Doctors with appointments, admissions or direct reports cannot be deleted.",
        confirmLabel: "Delete doctor",
        tone: "danger",
      })
    ) {
      const r = await run(() => actions.doctors.remove(d.doctor_id), {
        success: "Doctor deleted.",
      });
      if (r.ok) navigate("/doctors");
    }
  };

  return (
    <>
      <section className="card mb-6 flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-4">
          <Avatar name={doctorName(d)} seed={d.doctor_id} size="xl" />
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-2xl">{doctorName(d)}</h1>
              <StatusBadge kind="active" value={d.is_active} />
            </div>
            <p className="text-sm text-muted">
              {idLabel("doctors", d.doctor_id)} · {d.speciality}
            </p>
            <p className="mt-1 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-muted">
              <span className="inline-flex items-center gap-1.5">
                <Mail className="h-4 w-4" aria-hidden="true" />
                {d.email}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Building2 className="h-4 w-4" aria-hidden="true" />
                {dept?.department_name}
              </span>
            </p>
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          {d.is_active ==='Y' && (
            <Link
              className="btn btn-primary"
              to={`/appointments?action=book&doctor=${d.doctor_id}`}
            >
              <CalendarPlus className="h-4 w-4" aria-hidden="true" />
              Book appointment
            </Link>
          )}
          <button
            className="btn btn-secondary"
            onClick={() => setEditing(true)}
          >
            <Pencil className="h-4 w-4" aria-hidden="true" />
            Edit
          </button>
          <button className="btn btn-danger-soft" onClick={remove}>
            <Trash2 className="h-4 w-4" aria-hidden="true" />
            Delete
          </button>
        </div>
      </section>

      <div className="mb-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          icon={CalendarDays}
          label="Total appointments"
          value={all.length}
          tone="info"
        />
        <StatCard
          icon={CalendarDays}
          label="Upcoming"
          value={all.filter((a) => a.status === "Scheduled").length}
          tone="warning"
        />
        <StatCard
          icon={CalendarDays}
          label="Completed"
          value={all.filter((a) => a.status === "Completed").length}
          tone="success"
        />
        <StatCard
          icon={Wallet}
          label="Consultation fee"
          value={money(d.consultation_fee)}
        />
      </div>

      <div className="grid gap-5 lg:grid-cols-3">
        <div className="space-y-5">
          <Section title="Details">
            <DetailGrid
              cols={1}
              items={[
                {
                  label: "Department",
                  value: dept
                    ? `${dept.department_name}${dept.is_active === 'N' ? '(Inactive)' :  ''}`
                    : "—",
                },
                { label: "Department phone", value: dept?.phone || "—" },
                { label: "Hire date", value: fmtDate(d.hire_date) },
              ]}
            />
          </Section>
          <Section title="Reporting hierarchy">
            {chain.length === 0 && !boss && reports.length === 0 ? (
              <p className="text-sm text-muted">No reporting relationships.</p>
            ) : (
              <ol className="space-y-2 text-sm">
                {chain.map((x) => (
                  <li key={x.doctor_id}>
                    <Link className="link" to={`/doctors/${x.doctor_id}`}>
                      {doctorName(x)}
                    </Link>{" "}
                    <span className="text-muted">· {x.speciality}</span>
                  </li>
                ))}
                <li className="rounded-lg bg-brand-soft px-3 py-2 font-semibold text-brand-text">
                  {doctorName(d)}
                </li>
                {reports.map((x) => (
                  <li
                    key={x.doctor_id}
                    className="ml-5 border-l border-line pl-3"
                  >
                    <Link className="link" to={`/doctors/${x.doctor_id}`}>
                      {doctorName(x)}
                    </Link>{" "}
                    <span className="text-muted">· {x.speciality}</span>
                  </li>
                ))}
              </ol>
            )}
          </Section>
        </div>
        <Section
          className="lg:col-span-2"
          flush
          title="Appointments"
          action={
            <FilterSelect
              label="Status"
              value={status}
              onChange={setStatus}
              options={APPT_STATUSES.map((s) => ({
                value: s,
                label: APPT_LABEL[s],
              }))}
              allLabel="All statuses"
            />
          }
        >
          {appts.length === 0 ? (
            <p className="p-6 text-center text-sm text-muted">
              No appointments.
            </p>
          ) : (
            <ul className="max-h-[32rem] divide-y divide-line overflow-y-auto scroll-thin">
              {appts.slice(0, 40).map((a) => (
                <li key={a.appointment_id}>
                  <Link
                    to={`/appointments?open=${a.appointment_id}`}
                    className="flex items-center justify-between gap-3 px-4 py-3 hover:bg-elevated"
                  >
                    <span className="min-w-0">
                      <span className="block truncate text-sm font-medium">
                        {L.patientName(a.patient_id)}
                      </span>
                      <span className="block truncate text-xs text-muted">
                        {fmtDateTime(a.appointment_at)} · {a.reason}
                      </span>
                    </span>
                    <StatusBadge kind="appointment" value={a.status} />
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </Section>
      </div>
      {editing && <DoctorDrawer doctor={d} onClose={() => setEditing(false)} />}
    </>
  );
}
