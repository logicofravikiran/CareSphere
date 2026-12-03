# CareSphere — Hospital Management System (frontend)

A premium, responsive hospital management UI built with React + Vite. It runs fully offline against **LocalStorage** with realistic demo data, and is structured so a real backend can be plugged in later without touching the UI.

## Features

- **11 modules:** Departments, Doctors, Patients, Appointments, Medical Records, Prescriptions, Rooms, Admissions, Billing, Payments, plus a patient-centric profile (tabs + timeline built from real data).
- **Appointments:** card, list and calendar views (FullCalendar Day/Week/Month), slot picker that disables booked/past times, reschedule, cancel, no-show, complete → create record.
- **Admissions:** admit, transfer (old admission closed as TRANSFERRED, new one created) and discharge. Room occupancy is _derived_ from active admissions, never stored.
- **Billing / Payments:** bill status and balance derived from payments, partial payments, overpayment and non-positive amounts rejected, method analytics, printable invoice.
- **Prescriptions:** multi-medicine, printable.
- **Dashboard:** KPIs and Recharts charts computed from stored data.
- **UX:** collapsible sidebar, breadcrumbs, global search, notifications, light/dark theme (teal #0F766E), toasts, confirm dialogs (no `alert()`), drawers for quick forms, full pages for complex flows, unsaved-changes guards, pagination/search/filter/sort, print layouts, keyboard and screen-reader support, mobile drawer navigation.
- **Settings:** theme, data mode, reset demo data (confirmed), app info.

## Stack

React 18, Vite 5, JavaScript, React Router 6, Axios, Tailwind CSS 3 (+ CSS variables), Recharts, FullCalendar, Lucide React, Vitest.

## Getting started

```bash
npm install
npm run dev        # http://localhost:5173
npm run build      # production build in dist/
npm run preview    # serve the build
npx vitest run     # unit tests
```

Browser workflow tests (need Playwright and a running preview on :4173):

```bash
npx vite build && npx vite preview --port 4173 --strictPort &
NODE_PATH=$(npm root -g) node tests/e2e/smoke.cjs
NODE_PATH=$(npm root -g) node tests/e2e/flows.cjs
```

## Environment variables (`.env.example`)

| Variable            | Default                     | Meaning                                 |
| ------------------- | --------------------------- | --------------------------------------- |
| `VITE_DATA_MODE`    | `local`                     | `local` (LocalStorage) or `api` (Axios) |
| `VITE_API_BASE_URL` | `http://localhost:8080/api` | Used only in `api` mode                 |

## Architecture

```
UI (pages, features, components)
  → hooks / DataContext (actions)
    → domain services (validation, business rules; throw ValidationError)
      → repositories
        → provider: localProvider (LocalStorage) | apiProvider (Axios)
```

- `src/services/local` — LocalStorage under the `caresphere:v1:` prefix; seeds on first launch and re-seeds if stored data is malformed.
- `src/services/domain` — rules: slot conflicts, room availability, admission lifecycle, payment validation.
- `src/utils/selectors.js` — one lookup object (`L`) with relationship maps and derived data (bill status, room occupancy, timelines).
- `src/pages` — route screens; `src/features` — module-specific drawers/components; `src/components` — shared UI.

## Demo data and reset

Demo data (fictional people, medicines and hospital) is generated deterministically on first launch. **Settings → Reset demo data** (with confirmation) restores it. Clearing site data in the browser does the same.

## Future backend integration

`src/services/api/apiProvider.js` maps each collection to REST endpoints. **Every endpoint there is unconfirmed** (marked `TODO(confirm)`); nothing has been tested against a real server. The existing Oracle schema is respected (snake_case fields, no schema changes assumed). Set `VITE_DATA_MODE=api` only after confirming endpoints and payloads with the backend team.

## Known limitations

- API mode is a scaffold only; it is not verified against any backend.
- No authentication or roles (none was specified; none is faked).
- Multi-step local writes (e.g. transfer = close + create) are not atomic if the browser is interrupted midway.
- Payments are immutable once recorded (void is the correction path).
- Data is per-browser; there is no multi-user sync.
