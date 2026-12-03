import { LogOut, ArrowRightLeft } from "lucide-react";
import FormDrawer from "../../components/common/FormDrawer";
import Combobox from "../../components/common/Combobox";
import { TextField, TextAreaField } from "../../components/common/Fields";
import { useData } from "../../context/DataContext";
import { useToast } from "../../context/ToastContext";
import { useConfirm } from "../../context/ConfirmContext";
import { useNavigate } from "react-router-dom";
import { useForm } from "../../hooks/useForm";
import {
  toDateTimeInput,
  fmtDateTime,
  money,
  idLabel,
} from "../../utils/format";

const nowInput = () => toDateTimeInput(new Date());

export function DischargeDrawer({ admission: a, onClose }) {
  const { L, actions } = useData();
  const toast = useToast();
  const confirm = useConfirm();
  const navigate = useNavigate();
  const form = useForm({ discharged_at: nowInput() });
  const c = L.admissionCtx(a);
  const save = async (v) => {
    await actions.admissions.discharge(a.admission_id, v);
    form.markClean();
    toast.success(
      `${L.patientName(a.patient_id)} was discharged. ${L.roomLabel(a.room_id)} is available again.`,
    );
    onClose();
    if (
      await confirm({
        title: "Create a bill for this stay?",
        message: `Room charges so far come to about ${money(c.charges)}. You can create the bill now or later from Billing.`,
        confirmLabel: "Create bill",
        cancelLabel: "Later",
      })
    )
      navigate(
        `/billing/new?patient=${a.patient_id}&admission=${a.admission_id}`,
      );
  };
  return (
    <FormDrawer
      onClose={onClose}
      title="Discharge patient"
      subtitle={`${L.patientName(a.patient_id)} · ${L.roomLabel(a.room_id)}`}
      form={form}
      onSave={save}
      submitLabel="Discharge patient"
    >
      <div className="rounded-lg border border-line bg-elevated p-3.5 text-sm">
        <p>Admitted {fmtDateTime(a.admitted_at)}</p>
        <p className="mt-1 text-muted">
          Discharging closes this admission and releases{" "}
          {L.roomLabel(a.room_id)} for new admissions.
        </p>
      </div>
      <TextField
        label="Discharge date & time"
        type="datetime-local"
        required
        min={toDateTimeInput(a.admitted_at)}
        max={nowInput()}
        {...form.bind("discharged_at")}
      />
      <p className="text-xs text-muted">
        <LogOut className="mr-1 inline h-3.5 w-3.5" aria-hidden="true" />
        Estimated room charges: {money(c.charges)} ({c.days} day
        {c.days > 1 ? "s" : ""})
      </p>
    </FormDrawer>
  );
}

export function TransferDrawer({ admission: a, onClose }) {
  const { db, L, actions } = useData();
  const toast = useToast();
  const form = useForm({ room_id: "", transferred_at: nowInput(), note: "" });
  const options = db.rooms
    .filter((r) => r.room_id !== a.room_id)
    .map((r) => {
      const i = L.roomInfo(r);
      const free = i.status === "AVAILABLE";
      return {
        value: r.room_id,
        label: `Room ${r.room_number} · ${r.room_type}`,
        sub: `${i.department?.department_name || ""} · Floor ${r.floor_no} · ${money(r.daily_rate)}/day`,
        disabled: !free,
        note: free
          ? undefined
          : i.status === "OCCUPIED"
            ? "Occupied"
            : "Maintenance",
      };
    })
    .sort((x, y) => Number(x.disabled) - Number(y.disabled));
  const save = async (v) => {
    const res = await actions.admissions.transfer(a.admission_id, v);
    form.markClean();
    toast.success(
      `Transferred to ${L.roomLabel(Number(v.room_id))}. The previous room is now free.`,
    );
    onClose(res);
  };
  return (
    <FormDrawer
      onClose={() => onClose()}
      title="Transfer patient"
      subtitle={`${L.patientName(a.patient_id)} · currently ${L.roomLabel(a.room_id)}`}
      form={form}
      onSave={save}
      submitLabel="Transfer patient"
    >
      <Combobox
        label="New room"
        required
        options={options}
        value={form.values.room_id}
        onChange={(v) => form.set("room_id", v)}
        error={form.errors.room_id}
        placeholder="Search rooms"
        hint="Occupied and maintenance rooms are shown but can't be selected."
      />
      <TextField
        label="Transfer date & time"
        type="datetime-local"
        required
        min={toDateTimeInput(a.admitted_at)}
        max={nowInput()}
        {...form.bind("transferred_at")}
      />
      <TextAreaField
        label="Reason / note"
        rows={2}
        placeholder="Optional"
        {...form.bind("note")}
      />
      <p className="text-xs text-muted">
        <ArrowRightLeft
          className="mr-1 inline h-3.5 w-3.5"
          aria-hidden="true"
        />
        The current admission is closed as TRANSFERRED and a continuing
        admission starts in the new room.
      </p>
    </FormDrawer>
  );
}

export const admissionLabel = (id) => idLabel("admissions", id);
