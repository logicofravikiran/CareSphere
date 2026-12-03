import { useMemo, useState } from "react";
import {
  Plus,
  Mail,
  Building2,
  CalendarDays,
  Wallet,
  UserCog,
  Eye,
  Pencil,
  Trash2,
  Stethoscope,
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
import DoctorDrawer from "../../features/DoctorDrawer";
import { useData } from "../../context/DataContext";
import { useConfirm } from "../../context/ConfirmContext";
import { useRun } from "../../hooks/useRun";
import { useListView } from "../../hooks/useListView";
import { useQueryAction } from "../../hooks/useQueryAction";
import {
  doctorName,
  fmtDate,
  idLabel,
  money,
  plural,
} from "../../utils/format";

export default function DoctorsPage() {
  const { db, L, actions } = useData();
  const confirm = useConfirm();
  const run = useRun();
  const [editing, setEditing] = useState(null);
  useQueryAction("add", () => setEditing("new"));
  const specialties = useMemo(
    () => [...new Set(db.doctors.map((d) => d.speciality))].sort(),
    [db.doctors],
  );

  const view = useListView(db.doctors, {
    search: (d) =>
      `${doctorName(d)} ${idLabel("doctors", d.doctor_id)} ${d.doctor_id} ${d.speciality} ${d.email}`,
    filters: {
      dept: (d, v) => String(d.department_id) === v,
      specialty: (d, v) => d.speciality === v,
      status: (d, v) => d.is_active === v,
    },
    sorters: {
      name: (a, b) => doctorName(a).localeCompare(doctorName(b)),
      fee: (a, b) => b.consultation_fee - a.consultation_fee,
      senior: (a, b) => a.hire_date.localeCompare(b.hire_date),
    },
    defaultSort: "name",
  });

  const remove = async (d) => {
    if (
      await confirm({
        title: `Delete ${doctorName(d)}?`,
        message:
          "Doctors with appointments, admissions or direct reports cannot be deleted — mark them inactive instead.",
        confirmLabel: "Delete doctor",
        tone: "danger",
      })
    ) {
      await run(() => actions.doctors.remove(d.doctor_id), {
        success: `${doctorName(d)} was deleted.`,
      });
    }
  };

  return (
    <>
      <PageHeader
        title="Doctors"
        subtitle="Doctor directory with departments, specialties and reporting lines."
        actions={
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => setEditing("new")}
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            Add doctor
          </button>
        }
      />
      <Toolbar
        hasActive={view.hasActive}
        onClear={view.clear}
        summary={plural(view.total, "doctor")}
      >
        <SearchInput
          className="lg:w-72"
          value={view.q}
          onChange={view.setQuery}
          placeholder="Search name, ID, specialty…"
          label="Search doctors"
        />
        <FilterSelect
          label="Department"
          value={view.filters.dept}
          onChange={(v) => view.setFilter("dept", v)}
          options={db.departments.map((d) => ({
            value: d.department_id,
            label: d.department_name,
          }))}
          allLabel="All departments"
        />
        <FilterSelect
          label="Specialty"
          value={view.filters.specialty}
          onChange={(v) => view.setFilter("specialty", v)}
          options={specialties}
          allLabel="All specialties"
        />
        <FilterSelect
          label="Status"
          value={view.filters.status}
          onChange={(v) => view.setFilter("status", v)}
          options={[
            { value: "Y", label: "Active" },
            { value: "N", label: "Inactive" },
          ]}
          allLabel="All statuses"
        />
        <label className="flex items-center gap-2 text-sm text-muted lg:ml-auto">
          <span>Sort by</span>
          <select
            aria-label="Sort doctors"
            className="input w-auto"
            value={view.sort}
            onChange={(e) => view.setSort(e.target.value)}
          >
            <option value="name">Name</option>
            <option value="fee">Fee (high–low)</option>
            <option value="senior">Longest serving</option>
          </select>
        </label>
      </Toolbar>
      <CardList
        view={view}
        empty={{
          icon: Stethoscope,
          title: "No doctors",
          message: "Add a doctor to start scheduling.",
          action: (
            <button
              className="btn btn-primary"
              onClick={() => setEditing("new")}
            >
              Add doctor
            </button>
          ),
        }}
        render={(d) => {
          const boss = d.reports_to_doctor_id
            ? L.doctor.get(d.reports_to_doctor_id)
            : null;
          return (
            <RecordCard
              key={d.doctor_id}
              to={`/doctors/${d.doctor_id}`}
              avatar={<Avatar name={doctorName(d)} seed={d.doctor_id} />}
              eyebrow={idLabel("doctors", d.doctor_id)}
              title={doctorName(d)}
              subtitle={d.speciality}
              badges={<StatusBadge kind="active" value={d.is_active} />}
              meta={[
                { icon: Building2, value: L.deptName(d.department_id) },
                { icon: Mail, value: d.email },
                {
                  icon: CalendarDays,
                  label: "Hired",
                  value: fmtDate(d.hire_date),
                },
                {
                  icon: Wallet,
                  label: "Fee",
                  value: money(d.consultation_fee),
                },
                boss && {
                  icon: UserCog,
                  label: "Reports to",
                  value: doctorName(boss),
                },
              ]}
              actions={[
                {
                  label: "View doctor",
                  icon: Eye,
                  to: `/doctors/${d.doctor_id}`,
                },
                {
                  label: "Edit doctor",
                  icon: Pencil,
                  onClick: () => setEditing(d),
                },
                {
                  label: "Delete doctor",
                  icon: Trash2,
                  tone: "danger",
                  onClick: () => remove(d),
                },
              ]}
            />
          );
        }}
      />
      {editing && (
        <DoctorDrawer
          doctor={editing === "new" ? null : editing}
          onClose={() => setEditing(null)}
        />
      )}
    </>
  );
}
