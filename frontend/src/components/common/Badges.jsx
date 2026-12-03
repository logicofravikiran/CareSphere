import { CircleDot } from "lucide-react";
import { APPT_LABEL, BILL_LABEL } from "../../utils/constants";
import { titleCase } from "../../utils/format";

export function Badge({
  tone = "neutral",
  icon: Icon,
  children,
  className = "",
}) {
  return (
    <span className={`badge tone-${tone} ${className}`}>
      {Icon && <Icon className="h-3 w-3" aria-hidden="true" />}
      {children}
    </span>
  );
}

const MAPS = {
  appointment: {
    Scheduled: "info",
    Completed: "success",
    Cancelled: "neutral",
    No_show: "warning",
  },
  room: { AVAILABLE: "success", OCCUPIED: "violet", MAINTENANCE: "warning" },
  admission: { ADMITTED: "info", DISCHARGED: "success", TRANSFERRED: "violet" },
  bill: {
    OPEN: "info",
    PART_PAID: "warning",
    PAID: "success",
    VOID: "neutral",
  },
  active: { true: "success", false: "danger",Y:"success",N:"danger" },
  followup: {
    overdue: "danger",
    due: "warning",
    upcoming: "info",
    booked: "success",
  },
  validity: { active: "success", expired: "neutral" },
};
const LABELS = {
  appointment: (v) => APPT_LABEL[v] || v,
  bill: (v) => BILL_LABEL[v] || v,
  room: (v) => titleCase(v),
  admission: (v) => titleCase(v),
  active: (v) =>
  v === true || v === "Y" ? "Active" :
  v === false || v === "N" ? "Inactive" :
  "Unknown",
  followup: (v) =>
    ({
      overdue: "Follow-up overdue",
      due: "Follow-up due today",
      upcoming: "Follow-up planned",
      booked: "Follow-up booked",
    })[v] || v,
  validity: (v) => titleCase(v),
};

/** One badge component for every status in the system, so colours/wording stay consistent. */
export function StatusBadge({ kind, value, className = "" }) {
  const key = String(value);
  const tone = MAPS[kind]?.[key] || "neutral";
  const label = LABELS[kind]?.(value) ?? titleCase(key);
  return (
    <Badge tone={tone} icon={CircleDot} className={className}>
      {label}
    </Badge>
  );
}
