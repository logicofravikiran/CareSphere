import { Link } from "react-router-dom";
import {
  Pill,
  FilePlus2,
  CalendarDays,
  Stethoscope,
  Eye,
  Pencil,
  Printer,
} from "lucide-react";
import PageHeader from "../../components/common/PageHeader";
import RecordCard from "../../components/cards/RecordCard";
import Avatar from "../../components/common/Avatar";
import { StatusBadge } from "../../components/common/Badges";
import {
  SearchInput,
  FilterSelect,
  Toolbar,
} from "../../components/common/Controls";
import { CardList } from "../../components/common/Layout";
import { useData } from "../../context/DataContext";
import { useListView } from "../../hooks/useListView";
import {
  fmtDate,
  idLabel,
  plural,
  doctorName,
  todayStr,
} from "../../utils/format";

export default function PrescriptionsPage() {
  const { db, L } = useData();
  const today = todayStr();
  const rows = db.prescriptions.map((rx) => ({
    rx,
    c: L.rxCtx(rx),
    valid: rx.valid_until >= today ? "active" : "expired",
  }));
  const view = useListView(rows, {
    search: ({ rx, c }) =>
      `${idLabel("prescriptions", rx.prescription_id)} ${c.patient ? L.patientName(c.patient.patient_id) : ""} ${c.doctor ? L.doctorName(c.doctor.doctor_id) : ""} ${c.items.map((i) => i.medicine_name).join(" ")}`,
    filters: {
      validity: ({ valid }, v) => valid === v,
      doctor: ({ c }, v) => String(c.doctor?.doctor_id) === v,
    },
    sorters: {
      newest: (a, b) => b.rx.prescribed_at.localeCompare(a.rx.prescribed_at),
      oldest: (a, b) => a.rx.prescribed_at.localeCompare(b.rx.prescribed_at),
      expiry: (a, b) => a.rx.valid_until.localeCompare(b.rx.valid_until),
    },
    defaultSort: "newest",
  });
  return (
    <>
      <PageHeader
        title="Prescriptions"
        subtitle="Medicines prescribed from medical records. Open one to print it."
        actions={
          <Link to="/prescriptions/new" className="btn btn-primary">
            <FilePlus2 className="h-4 w-4" aria-hidden="true" />
            New prescription
          </Link>
        }
      />
      <Toolbar
        hasActive={view.hasActive}
        onClear={view.clear}
        summary={plural(view.total, "prescription")}
      >
        <SearchInput
          className="lg:w-72"
          value={view.q}
          onChange={view.setQuery}
          placeholder="Search ID, patient, doctor, medicine…"
          label="Search prescriptions"
        />
        <FilterSelect
          label="Validity"
          value={view.filters.validity}
          onChange={(v) => view.setFilter("validity", v)}
          options={[
            { value: "active", label: "Active" },
            { value: "expired", label: "Expired" },
          ]}
          allLabel="Any validity"
        />
        <FilterSelect
          label="Doctor"
          value={view.filters.doctor}
          onChange={(v) => view.setFilter("doctor", v)}
          options={db.doctors.map((d) => ({
            value: d.doctor_id,
            label: doctorName(d),
          }))}
          allLabel="All doctors"
        />
        <label className="flex items-center gap-2 text-sm text-muted lg:ml-auto">
          <span>Sort by</span>
          <select
            aria-label="Sort prescriptions"
            className="input w-auto"
            value={view.sort}
            onChange={(e) => view.setSort(e.target.value)}
          >
            <option value="newest">Newest</option>
            <option value="oldest">Oldest</option>
            <option value="expiry">Expiring soonest</option>
          </select>
        </label>
      </Toolbar>
      <CardList
        view={view}
        empty={{
          icon: Pill,
          title: "No prescriptions",
          message: "Create one from a medical record.",
        }}
        render={({ rx, c, valid }) => (
          <RecordCard
            key={rx.prescription_id}
            to={`/prescriptions/${rx.prescription_id}`}
            avatar={
              <Avatar
                name={c.patient ? L.patientName(c.patient.patient_id) : "?"}
                seed={c.patient?.patient_id}
              />
            }
            eyebrow={idLabel("prescriptions", rx.prescription_id)}
            title={
              c.patient
                ? L.patientName(c.patient.patient_id)
                : "Unknown patient"
            }
            subtitle={c.items.map((i) => i.medicine_name).join(", ")}
            badges={<StatusBadge kind="validity" value={valid} />}
            meta={[
              {
                icon: Stethoscope,
                value: c.doctor ? L.doctorName(c.doctor.doctor_id) : "—",
              },
              {
                icon: CalendarDays,
                label: "Prescribed",
                value: fmtDate(rx.prescribed_at),
              },
              {
                icon: CalendarDays,
                label: "Valid until",
                value: fmtDate(rx.valid_until),
              },
            ]}
            footer={
              <span className="text-xs text-muted">
                {plural(c.items.length, "medicine")} ·{" "}
                {c.record ? idLabel("medicalRecords", c.record.record_id) : ""}
              </span>
            }
            actions={[
              {
                label: "View prescription",
                icon: Eye,
                to: `/prescriptions/${rx.prescription_id}`,
              },
              {
                label: "Edit prescription",
                icon: Pencil,
                to: `/prescriptions/${rx.prescription_id}/edit`,
              },
              {
                label: "Print prescription",
                icon: Printer,
                to: `/prescriptions/${rx.prescription_id}?print=1`,
              },
            ]}
          />
        )}
      />
    </>
  );
}
