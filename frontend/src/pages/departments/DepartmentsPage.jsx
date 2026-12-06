import { useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import {
  Plus,
  Phone,
  Stethoscope,
  BedDouble,
  Network,
  Eye,
  Pencil,
  Trash2,
  Building2,
} from "lucide-react";
import PageHeader from "../../components/common/PageHeader";
import RecordCard from "../../components/cards/RecordCard";
import FormDrawer from "../../components/common/FormDrawer";
import { Drawer } from "../../components/dialogs/Overlay";
import { StatusBadge } from "../../components/common/Badges";
import {
  SearchInput,
  FilterSelect,
  Toolbar,
} from "../../components/common/Controls";
import { CardList, DetailGrid, Section } from "../../components/common/Layout";
import {
  TextField,
  SelectField,
  ToggleField,
} from "../../components/common/Fields";
import Avatar from "../../components/common/Avatar";
import { useData } from "../../context/DataContext";
import { useConfirm } from "../../context/ConfirmContext";
import { useToast } from "../../context/ToastContext";
import { useRun } from "../../hooks/useRun";
import { useForm } from "../../hooks/useForm";
import { useListView } from "../../hooks/useListView";
import { useQueryAction } from "../../hooks/useQueryAction";
import { departmentDescendants } from "../../utils/selectors";
import { idLabel, doctorName, plural } from "../../utils/format";

function DepartmentDrawer({ dept, onClose }) {
  const { db, actions } = useData();
  const toast = useToast();
  const form = useForm({
    department_name: dept?.department_name || "",
    phone: dept?.phone || "",
    parent_department_id: dept?.parent_department_id ?? "",
    is_active: dept ? dept.is_active === "Y" : true,
  });
  const blocked = dept
    ? new Set([
        dept.department_id,
        ...departmentDescendants(db.departments, dept.department_id),
      ])
    : new Set();
  const parents = db.departments
    .filter((d) => !blocked.has(d.department_id))
    .map((d) => ({ value: d.department_id, label: d.department_name }));
  const save = async (v) => {
    const payload = {
  ...v,
  parent_department_id: v.parent_department_id === "" 
    ? null 
    : Number(v.parent_department_id),
  is_active: v.is_active ? "Y" : "N"
};
    
    console.log("Department payload before API:", payload);


    const r = await actions.departments.save(
      payload,
      dept?.department_id ?? null,
    );
    form.markClean();
    toast.success(`${r.department_name} was ${dept ? "updated" : "added"}.`);
    onClose();
  };
  return (
    <FormDrawer
      onClose={onClose}
      title={dept ? "Edit department" : "Add department"}
      subtitle={
        dept
          ? idLabel("departments", dept.department_id)
          : "Create a new hospital department"
      }
      form={form}
      onSave={save}
      submitLabel={dept ? "Save changes" : "Add department"}
    >
      <TextField
        label="Department name"
        required
        {...form.bind("department_name")}
      />
      <TextField
        label="Phone"
        type="tel"
        placeholder="+91 22 5550 0100"
        {...form.bind("phone")}
      />
      <SelectField
        label="Parent department"
        placeholder="None (top-level)"
        options={parents}
        hint="Optional. Use for sub-departments."
        {...form.bind("parent_department_id")}
      />
      <ToggleField
        label="Active"
        hint="Inactive departments can't receive new doctors."
        checked={form.values.is_active}
        onChange={(e) => form.set("is_active", e.target.checked)}
      />
    </FormDrawer>
  );
}

function DepartmentDetail({ dept, onClose, onEdit }) {
  const { L } = useData();
  const docs = L.doctorsByDept.get(dept.department_id) || [];
  const rooms = L.roomsByDept.get(dept.department_id) || [];
  const kids = L.childDepts.get(dept.department_id) || [];
  const parent = dept.parent_department_id
    ? L.department.get(dept.parent_department_id)
    : null;
  return (
    <Drawer
      open
      onClose={onClose}
      title={dept.department_name}
      subtitle={idLabel("departments", dept.department_id)}
      width="lg"
      footer={
        <button type="button" className="btn btn-primary" onClick={onEdit}>
          <Pencil className="h-4 w-4" aria-hidden="true" />
          Edit department
        </button>
      }
    >
      <DetailGrid
        items={[
          {
            label: "Status",
            value: <StatusBadge kind="active" value={dept.is_active} />,
          },
          { label: "Phone", value: dept.phone || "—" },
          {
            label: "Parent department",
            value: parent ? (
              <Link
                className="link"
                to={`/departments/${parent.department_id}`}
              >
                {parent.department_name}
              </Link>
            ) : (
              "None (top-level)"
            ),
          },
          {
            label: "Sub-departments",
            value: kids.length
              ? kids.map((k) => k.department_name).join(", ")
              : "None",
          },
        ]}
      />
      <h3 className="mb-2 mt-6 text-sm font-semibold">
        Doctors ({docs.length})
      </h3>
      {docs.length === 0 ? (
        <p className="text-sm text-muted">No doctors assigned.</p>
      ) : (
        <ul className="divide-y divide-line rounded-lg border border-line">
          {docs.map((d) => (
            <li key={d.doctor_id}>
              <Link
                to={`/doctors/${d.doctor_id}`}
                className="flex items-center gap-3 px-3 py-2.5 hover:bg-elevated"
              >
                <Avatar name={doctorName(d)} seed={d.doctor_id} size="sm" />
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-medium">
                    {doctorName(d)}
                  </span>
                  <span className="block truncate text-xs text-muted">
                    {d.speciality}
                  </span>
                </span>
                <StatusBadge kind="active" value={d.is_active} />
              </Link>
            </li>
          ))}
        </ul>
      )}
      <h3 className="mb-2 mt-6 text-sm font-semibold">
        Rooms ({rooms.length})
      </h3>
      {rooms.length === 0 ? (
        <p className="text-sm text-muted">No rooms assigned.</p>
      ) : (
        <div className="flex flex-wrap gap-2">
          {rooms.map((r) => (
            <Link key={r.room_id} to="/rooms" className="badge tone-neutral">
              Room {r.room_number} · {r.room_type}
            </Link>
          ))}
        </div>
      )}
    </Drawer>
  );
}

export default function DepartmentsPage() {
  const { db, L, actions } = useData();
  const { id } = useParams();
  const navigate = useNavigate();
  const confirm = useConfirm();
  const run = useRun();
  const [editing, setEditing] = useState(null); // null | 'new' | department
  useQueryAction("add", () => setEditing("new"));

  console.log(
    "Department data:",
    db.departments.map((d) => ({
      id: d.department_id,
      name: d.department_name,
      status: d.is_active,
      type: typeof d.is_active,
    })),
  );

  const view = useListView(db.departments, {
    search: (d) =>
      `${d.department_name} ${idLabel("departments", d.department_id)}`,
    filters: {
      status: (d, v) => d.is_active === v,
      level: (d, v) =>
        v === "top"
          ? d.parent_department_id == null
          : d.parent_department_id != null,
    },
    sorters: {
      name: (a, b) => a.department_name.localeCompare(b.department_name),
      doctors: (a, b) =>
        (L.doctorsByDept.get(b.department_id)?.length || 0) -
        (L.doctorsByDept.get(a.department_id)?.length || 0),
    },
    defaultSort: "name",
  });

  console.log("Selected filter:", view.filters.status);
  console.log("Filtered departments:", view.items);
  const viewing = id ? L.department.get(Number(id)) : null;

  const remove = async (d) => {
    if (
      await confirm({
        title: `Delete ${d.department_name}?`,
        message:
          "Departments that still have doctors, rooms or sub-departments cannot be deleted.",
        confirmLabel: "Delete department",
        tone: "danger",
      })
    ) {
      await run(() => actions.departments.remove(d.department_id), {
        success: `${d.department_name} was deleted.`,
      });
    }
  };

  return (
    <>
      <PageHeader
        title="Departments"
        subtitle="Hospital departments, their hierarchy and the doctors assigned to them."
        actions={
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => setEditing("new")}
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            Add department
          </button>
        }
      />
      <Toolbar
        hasActive={view.hasActive}
        onClear={view.clear}
        summary={plural(view.total, "department")}
      >
        <SearchInput
          className="lg:w-72"
          value={view.q}
          onChange={view.setQuery}
          placeholder="Search departments…"
          label="Search departments"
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
        <FilterSelect
          label="Level"
          value={view.filters.level}
          onChange={(v) => view.setFilter("level", v)}
          options={[
            { value: "top", label: "Top-level" },
            { value: "sub", label: "Sub-departments" },
          ]}
          allLabel="All levels"
        />
        <label className="flex items-center gap-2 text-sm text-muted lg:ml-auto">
          <span>Sort by</span>
          <select
            aria-label="Sort departments"
            className="input w-auto"
            value={view.sort}
            onChange={(e) => view.setSort(e.target.value)}
          >
            <option value="name">Name</option>
            <option value="doctors">Most doctors</option>
          </select>
        </label>
      </Toolbar>
      <CardList
        view={view}
        empty={{
          icon: Building2,
          title: "No departments",
          message: "Add your first department.",
          action: (
            <button
              className="btn btn-primary"
              onClick={() => setEditing("new")}
            >
              Add department
            </button>
          ),
        }}
        render={(d) => {
          const n = L.doctorsByDept.get(d.department_id)?.length || 0;
          const rooms = L.roomsByDept.get(d.department_id)?.length || 0;
          const parent = d.parent_department_id
            ? L.department.get(d.parent_department_id)
            : null;
          return (
            <RecordCard
              key={d.department_id}
              onClick={() => navigate(`/departments/${d.department_id}`)}
              eyebrow={idLabel("departments", d.department_id)}
              title={d.department_name}
              avatar={
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg ring-1 ring-inset tone-brand">
                  <Building2 className="h-5 w-5" aria-hidden="true" />
                </span>
              }
              subtitle={
                parent
                  ? `Under ${parent.department_name}`
                  : "Top-level department"
              }
              badges={<StatusBadge kind="active" value={d.is_active} />}
              meta={[
                { icon: Phone, value: d.phone || "No phone" },
                { icon: Stethoscope, value: plural(n, "doctor") },
                { icon: BedDouble, value: plural(rooms, "room") },
                L.childDepts.get(d.department_id)?.length && {
                  icon: Network,
                  value: plural(
                    L.childDepts.get(d.department_id).length,
                    "sub-department",
                  ),
                },
              ]}
              actions={[
                {
                  label: "View department",
                  icon: Eye,
                  onClick: () => navigate(`/departments/${d.department_id}`),
                },
                {
                  label: "Edit department",
                  icon: Pencil,
                  onClick: () => setEditing(d),
                },
                {
                  label: "Delete department",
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
        <DepartmentDrawer
          dept={editing === "new" ? null : editing}
          onClose={() => setEditing(null)}
        />
      )}
      {viewing && !editing && (
        <DepartmentDetail
          dept={viewing}
          onClose={() => navigate("/departments")}
          onEdit={() => setEditing(viewing)}
        />
      )}
    </>
  );
}
