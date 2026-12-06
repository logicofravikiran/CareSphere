// API data provider (Axios -> future Spring Boot backend).
//
// ⚠️  NOT OPERATIONAL YET. The Spring Boot APIs do not exist, so nothing here is a confirmed contract.
// Every endpoint below is an ASSUMPTION marked "TODO(confirm)". When the backend ships:
//   1. confirm/adjust ENDPOINTS,
//   2. implement `fromApi` / `toApi` if JSON field names differ from the Oracle column names used by the UI
//      (e.g. camelCase in Java DTOs vs snake_case here) and boolean/number mapping for IS_ACTIVE flags,
//   3. decide how composite keys (prescription items) and bulk operations are exposed.
import { http } from "./httpClient";
import { ENTITY } from "../../utils/constants";

/** TODO(confirm): collection -> REST path relative to VITE_API_BASE_URL. */
export const ENDPOINTS = {
  departments: "/departments",
  doctors: "/doctors",
  patients: "/patients",
  appointments: "/appointments",
  medicalRecords: "/medical-records",
  prescriptions: "/prescriptions",
  prescriptionItems: "/prescription-items", // TODO(confirm): may instead be nested under /prescriptions/{id}/items
  rooms: "/rooms",
  admissions: "/admissions",
  bills: "/bills",
  payments: "/payments",
};

/** TODO(confirm): translate between API JSON and the UI's schema-shaped records. Identity for now. */
const fromApi = (collection, row) => {
  if (collection === "doctors") {
    return {
      ...row,
      department_id: row.department?.department_id ?? null,
      is_active: row.is_active,
    };
  } else if (collection == "appointments") {
    return {
      ...row,
      patient_id: row.patient?.patient_id ?? null,
      doctor_id: row.doctor?.doctor_id ?? null,
      appointment_at: row.appointment_at,
    };
  } else if (collection === "medicalRecords") {
    return {
      ...row,

      appointment_id: row.appointment?.appointment_id ?? null,

      patient_id: row.appointment?.patient?.patient_id ?? null,

      doctor_id: row.appointment?.doctor?.doctor_id ?? null,

      visit_date: row.recorded_at ?? null,
    };
  } else if(collection==="departments"){
    return {
      ...row,
      is_active: row.is_active
    };
  }else if (collection==="rooms"){
    return {
      ...row,
      department_id:row.department?.department_id??null
    };
  }else if(collection==="admissions"){
    return {
      ...row,
      patient_id : row.patient?.patient_id??null,
      admitting_doctor_id : row.doctor?.doctor_id??null,
      room_id: row.room?.room_id??null,
    };
  }else if(collection==="bills"){
    return {
      ...row,
      patient_id:row.patient?.patient_id??null,
      admission_id : row.admission?.admission_id??null,
    };
  }
  else if(collection==="payments"){
    return {
      ...row,
      bill_id:row.bill?.bill_id??null,
    };
  }
  else if(collection==="prescriptions"){
    return {
      ...row,
      record_id:row.medical_record?.record_id??null,
      // patient_id:row.medical_record?.appointment?.patient?.patient_id??null

    };
  }

  return row;
};
// const fromApi = (_collection,row) => row;
const toApi = (collection, row) => {
  if (collection === "departments") {
    return {
      ...row,
      is_active:
        row.is_active === true || row.is_active === "Y" ? "Y" : "N",
    };
  }

  return row;
};
const unwrapList = (data) =>
  Array.isArray(data) ? data : (data?.content ?? data?.items ?? []);
const notReady = (what) => {
  throw new Error(
    `API mode: ${what} is not implemented yet — backend endpoint unconfirmed.`,
  );
};

export const apiProvider = {
  mode: "api",
  async init() {
    return { status: "ok" };
  },
  async reset() {
    return notReady("demo data reset");
  },

  async list(collection) {
    const { data } = await http.get(ENDPOINTS[collection]); // TODO(confirm): pagination, filtering
    return unwrapList(data).map((r) => fromApi(collection, r));
  },
  async get(collection, id) {
    const { data } = await http.get(`${ENDPOINTS[collection]}/${id}`);
    return fromApi(collection, data);
  },
  async create(collection, row) {
    const { data } = await http.post(
      ENDPOINTS[collection],
      toApi(collection, row),
    );
    return fromApi(collection, data);
  },
  async update(collection, id, patch) {
    const { data } = await http.put(
      `${ENDPOINTS[collection]}/${id}`,
      toApi(collection, patch),
    ); // TODO(confirm): PUT vs PATCH
    return fromApi(collection, data);
  },
  async remove(collection, id) {
    await http.delete(`${ENDPOINTS[collection]}/${id}`);
  },
  async removeWhere() {
    return notReady("bulk delete (needed to replace prescription items)");
  },
  usage: () => 0,
  idField: (collection) => ENTITY[collection].idField,
};
