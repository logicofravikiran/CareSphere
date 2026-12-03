import { useState } from "react";
import { Link, useParams } from "react-router-dom";
import { ArrowRightLeft, LogOut, Receipt } from "lucide-react";
import PageHeader from "../../components/common/PageHeader";
import {
  Section,
  DetailGrid,
  NotFoundCard,
  KV,
} from "../../components/common/Layout";
import { StatusBadge } from "../../components/common/Badges";
import {
  DischargeDrawer,
  TransferDrawer,
} from "../../features/admissions/AdmissionDrawers";
import { useData } from "../../context/DataContext";
import { useCrumb } from "../../context/BreadcrumbContext";
import { fmtDateTime, idLabel, money } from "../../utils/format";

export default function AdmissionDetailPage() {
  const { id } = useParams();
  const { L } = useData();
  const [drawer, setDrawer] = useState(null);
  const a = L.admission.get(Number(id));
  useCrumb(a ? idLabel("admissions", a.admission_id) : null);
  if (!a)
    return (
      <NotFoundCard
        what="Admission"
        backTo="/admissions"
        backLabel="Back to admissions"
      />
    );
  const c = L.admissionCtx(a);
  const active = a.admission_status === "ADMITTED";
  const history = L.admissionsOf(a.patient_id);
  return (
    <>
      <PageHeader
        title={`Admission ${idLabel("admissions", a.admission_id)}`}
        subtitle={`${L.patientName(a.patient_id)} · ${L.roomLabel(a.room_id)}`}
        actions={
          <>
            <Link
              className="btn btn-secondary"
              to={`/billing/new?patient=${a.patient_id}&admission=${a.admission_id}`}
            >
              <Receipt className="h-4 w-4" aria-hidden="true" />
              Create bill
            </Link>
            {active && (
              <>
                <button
                  className="btn btn-secondary"
                  onClick={() => setDrawer("transfer")}
                >
                  <ArrowRightLeft className="h-4 w-4" aria-hidden="true" />
                  Transfer
                </button>
                <button
                  className="btn btn-primary"
                  onClick={() => setDrawer("discharge")}
                >
                  <LogOut className="h-4 w-4" aria-hidden="true" />
                  Discharge
                </button>
              </>
            )}
          </>
        }
      />
      <div className="grid gap-5 lg:grid-cols-3">
        <Section
          className="lg:col-span-2"
          title="Admission details"
          action={<StatusBadge kind="admission" value={a.admission_status} />}
        >
          <DetailGrid
            items={[
              {
                label: "Patient",
                value: (
                  <Link className="link" to={`/patients/${a.patient_id}`}>
                    {L.patientName(a.patient_id)}
                  </Link>
                ),
              },
              {
                label: "Admitting doctor",
                value: c.doctor ? (
                  <Link className="link" to={`/doctors/${c.doctor.doctor_id}`}>
                    {L.doctorName(c.doctor.doctor_id)}
                  </Link>
                ) : (
                  "—"
                ),
              },
              {
                label: "Room",
                value: c.room
                  ? `Room ${c.room.room_number} · ${c.room.room_type} · Floor ${c.room.floor_no}`
                  : "—",
              },
              {
                label: "Department",
                value: c.department?.department_name || "—",
              },
              { label: "Admitted", value: fmtDateTime(a.admitted_at) },
              {
                label:
                  a.admission_status === "TRANSFERRED"
                    ? "Transferred out"
                    : "Discharged",
                value: a.discharged_at
                  ? fmtDateTime(a.discharged_at)
                  : "Still admitted",
              },
              { label: "Reason", value: a.admission_reason, wide: true },
            ]}
          />
          {(c.previous || c.next) && (
            <div className="mt-5 rounded-lg bg-elevated p-3.5 text-sm">
              {c.previous && (
                <p>
                  Transferred in from{" "}
                  <Link
                    className="link"
                    to={`/admissions/${c.previous.admission_id}`}
                  >
                    {L.roomLabel(c.previous.room_id)}
                  </Link>
                  .
                </p>
              )}
              {c.next && (
                <p>
                  Transferred out to{" "}
                  <Link
                    className="link"
                    to={`/admissions/${c.next.admission_id}`}
                  >
                    {L.roomLabel(c.next.room_id)}
                  </Link>
                  .
                </p>
              )}
            </div>
          )}
        </Section>
        <div className="space-y-5">
          <Section title="Stay summary">
            <div className="space-y-2">
              <KV label="Days" value={c.days} />
              <KV label="Daily rate" value={money(c.room?.daily_rate || 0)} />
              <KV label="Room charges" value={money(c.charges)} />
            </div>
          </Section>
          <Section title={`Bills (${c.bills.length})`} flush>
            {c.bills.length === 0 ? (
              <p className="p-4 text-sm text-muted">
                No bills linked to this admission.
              </p>
            ) : (
              <ul className="divide-y divide-line">
                {c.bills.map((b) => {
                  const i = L.billInfo(b);
                  return (
                    <li key={b.bill_id}>
                      <Link
                        to={`/billing/${b.bill_id}`}
                        className="flex items-center justify-between gap-2 px-4 py-3 hover:bg-elevated"
                      >
                        <span className="text-sm font-medium">
                          {idLabel("bills", b.bill_id)} · {money(i.total)}
                        </span>
                        <StatusBadge kind="bill" value={i.status} />
                      </Link>
                    </li>
                  );
                })}
              </ul>
            )}
          </Section>
          <Section title="Patient's admissions" flush>
            <ul className="divide-y divide-line">
              {history.map((h) => (
                <li key={h.admission_id}>
                  <Link
                    to={`/admissions/${h.admission_id}`}
                    className={`flex items-center justify-between gap-2 px-4 py-2.5 text-sm hover:bg-elevated ${h.admission_id === a.admission_id ? "font-semibold" : ""}`}
                  >
                    <span>
                      {L.roomLabel(h.room_id)} ·{" "}
                      {fmtDateTime(h.admitted_at).split(",")[0]}
                    </span>
                    <StatusBadge kind="admission" value={h.admission_status} />
                  </Link>
                </li>
              ))}
            </ul>
          </Section>
        </div>
      </div>
      {drawer === "discharge" && (
        <DischargeDrawer admission={a} onClose={() => setDrawer(null)} />
      )}
      {drawer === "transfer" && (
        <TransferDrawer admission={a} onClose={() => setDrawer(null)} />
      )}
    </>
  );
}
