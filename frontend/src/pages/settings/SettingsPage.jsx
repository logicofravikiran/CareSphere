import { Sun, Moon, Monitor, Database, RotateCcw, Info, Plug } from 'lucide-react';
import PageHeader from '../../components/common/PageHeader';
import { Section, KV } from '../../components/common/Layout';
import Logo from '../../components/common/Brand';
import { useTheme } from '../../context/ThemeContext';
import { useData } from '../../context/DataContext';
import { useConfirm } from '../../context/ConfirmContext';
import { useRun } from '../../hooks/useRun';
import { DATA_MODE } from '../../services/provider';
import { localProvider } from '../../services/local/localProvider';
import { API_BASE_URL, APP_VERSION } from '../../services/config';
import { ENDPOINTS } from '../../services/api/apiProvider';
import { COLLECTIONS } from '../../utils/constants';

const THEMES = [{ id: 'light', label: 'Light', icon: Sun }, { id: 'dark', label: 'Dark', icon: Moon }, { id: 'system', label: 'System', icon: Monitor }];
const NAMES = { departments: 'Departments', doctors: 'Doctors', patients: 'Patients', appointments: 'Appointments', medicalRecords: 'Medical records', prescriptions: 'Prescriptions', prescriptionItems: 'Prescription items', rooms: 'Rooms', admissions: 'Admissions', bills: 'Bills', payments: 'Payments' };

export default function SettingsPage() {
  const { preference, setTheme } = useTheme();
  const { db, actions } = useData();
  const confirm = useConfirm();
  const run = useRun();
  const local = DATA_MODE === 'local';

  const reset = async () => {
    const ok = await confirm({
      title: 'Reset demo data?', confirmLabel: 'Reset everything', tone: 'danger',
      message: <>All current data in this browser — including patients, appointments, admissions, bills and payments you created or changed — will be <strong>permanently lost</strong> and replaced with the original fictional dataset. Dashboard statistics reset with it.</>,
    });
    if (ok) await run(() => actions.system.resetDemoData(), { success: 'Demo data restored. All modules and statistics are back to the original dataset.' });
  };

  return (
    <>
      <PageHeader title="Settings" subtitle="Appearance, data and application information." />
      <div className="grid gap-5 lg:grid-cols-2">
        <Section title="Appearance" subtitle="Your preference is saved in this browser">
          <div role="radiogroup" aria-label="Theme" className="grid grid-cols-3 gap-2">
            {THEMES.map((t) => (
              <button key={t.id} type="button" role="radio" aria-checked={preference === t.id} onClick={() => setTheme(t.id)}
                className={`flex flex-col items-center gap-2 rounded-lg border p-4 text-sm font-medium transition-colors ${preference === t.id ? 'border-brand bg-brand-soft text-brand-text' : 'border-line hover:bg-elevated'}`}>
                <t.icon className="h-5 w-5" aria-hidden="true" />{t.label}
              </button>
            ))}
          </div>
        </Section>

        <Section title="Branding"><div className="flex items-center justify-between gap-4"><Logo /><p className="max-w-xs text-right text-xs text-muted">CareSphere — Hospital Management System. A medical cross inside a sphere.</p></div></Section>

        <Section title="Data" subtitle="Where CareSphere stores its records" className="lg:col-span-2">
          <div className="grid gap-6 md:grid-cols-2">
            <div className="space-y-2">
              <KV label="Data mode" value={<span className={`badge tone-${local ? 'brand' : 'info'}`}><Database className="h-3 w-3" aria-hidden="true" />{local ? 'Local (browser storage)' : 'API'}</span>} />
              {local ? <KV label="Storage used" value={`${(localProvider.usage() / 1024).toFixed(0)} KB`} /> : <KV label="Backend URL" value={API_BASE_URL} />}
              <p className="pt-2 text-xs text-muted">{local ? 'Data is fictional demo data kept in LocalStorage and survives page reloads. It is not shared between browsers.' : 'API mode is scaffolded only: endpoint mappings are unconfirmed until the Spring Boot backend exists.'}</p>
              {local && <button type="button" className="btn btn-danger-soft mt-3" onClick={reset}><RotateCcw className="h-4 w-4" aria-hidden="true" />Reset demo data</button>}
            </div>
            <dl className="grid grid-cols-2 gap-x-6 gap-y-1.5 text-sm">
              {COLLECTIONS.map((c) => <div key={c} className="flex justify-between"><dt className="text-muted">{NAMES[c]}</dt><dd className="font-medium">{db[c].length}</dd></div>)}
            </dl>
          </div>
        </Section>

        <Section title="Application" action={<Info className="h-4 w-4 text-muted" aria-hidden="true" />}>
          <div className="space-y-2"><KV label="Version" value={APP_VERSION} /><KV label="Stack" value="React · Vite · Tailwind" /><KV label="Charts / Calendar" value="Recharts · FullCalendar" /><KV label="Authentication" value="None (demo build)" /></div>
        </Section>

        <Section title="Future API integration" action={<Plug className="h-4 w-4 text-muted" aria-hidden="true" />} subtitle="Unconfirmed — paths are assumptions to verify with the backend">
          <ul className="space-y-1 text-xs">{Object.entries(ENDPOINTS).map(([k, v]) => <li key={k} className="flex justify-between"><span className="text-muted">{NAMES[k]}</span><code className="rounded bg-elevated px-1.5 py-0.5">{v}</code></li>)}</ul>
        </Section>
      </div>
    </>
  );
}
