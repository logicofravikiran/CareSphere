import { Link, useNavigate } from 'react-router-dom';
import { Bell, Menu, Moon, Sun, Plus, UserPlus, CalendarPlus, Hospital, Receipt, Wallet, Settings, AlertTriangle, Info, CircleAlert, PanelLeft } from 'lucide-react';
import Breadcrumbs from './Breadcrumbs';
import GlobalSearch from './GlobalSearch';
import Avatar from '../common/Avatar';
import { Dropdown } from '../common/Controls';
import { Tooltip } from '../common/Tooltip';
import { useTheme } from '../../context/ThemeContext';
import { useData } from '../../context/DataContext';
import { computeAlerts } from '../../utils/dashboard';
import { money } from '../../utils/format';

const QUICK = [
  { label: 'Register patient', to: '/patients/new', icon: UserPlus },
  { label: 'Book appointment', to: '/appointments?action=book', icon: CalendarPlus },
  { label: 'Admit patient', to: '/admissions/new', icon: Hospital },
  { label: 'Create bill', to: '/billing/new', icon: Receipt },
  { label: 'Record payment', to: '/payments?action=record', icon: Wallet },
];
const ALERT_ICON = { danger: CircleAlert, warning: AlertTriangle, info: Info };

export default function Navbar({ onToggleSidebar, isDesktop, collapsed }) {
  const { isDark, toggle } = useTheme();
  const { L } = useData();
  const navigate = useNavigate();
  const alerts = L ? computeAlerts(L) : [];

  return (
    <header className="no-print sticky top-0 z-20 flex h-16 items-center gap-2 border-b border-line bg-surface/95 px-3 backdrop-blur sm:gap-3 sm:px-6">
      <Tooltip label={isDesktop ? (collapsed ? 'Expand sidebar' : 'Collapse sidebar') : 'Open navigation'} side="bottom">
        <button type="button" className="btn-icon" onClick={onToggleSidebar} aria-label={isDesktop ? (collapsed ? 'Expand sidebar' : 'Collapse sidebar') : 'Open navigation'} aria-controls="app-sidebar" aria-expanded={isDesktop ? !collapsed : undefined}>
          {isDesktop ? <PanelLeft className="h-5 w-5" aria-hidden="true" /> : <Menu className="h-5 w-5" aria-hidden="true" />}
        </button>
      </Tooltip>
      <div className="hidden min-w-0 shrink lg:block lg:w-52 xl:w-64"><Breadcrumbs /></div>
      <GlobalSearch />

      <div className="flex shrink-0 items-center gap-1 sm:gap-1.5">
        <Dropdown label="Quick actions" buttonClass="btn btn-primary" trigger={<><Plus className="h-4 w-4" aria-hidden="true" /><span className="hidden sm:inline">New</span></>} panelClass="w-56">
          {({ close }) => (
            <ul role="menu" aria-label="Quick actions">
              {QUICK.map((q) => (
                <li key={q.to} role="none"><button role="menuitem" type="button" onClick={() => { close(); navigate(q.to); }} className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-sm text-ink hover:bg-elevated"><q.icon className="h-4 w-4 text-muted" aria-hidden="true" />{q.label}</button></li>
              ))}
            </ul>
          )}
        </Dropdown>

        <Dropdown label={`Notifications${alerts.length ? `, ${alerts.length} new` : ''}`} buttonClass="btn-icon relative" panelClass="w-80 max-w-[calc(100vw-1.5rem)]"
          trigger={<><Bell className="h-5 w-5" aria-hidden="true" />{alerts.length > 0 && <span className="absolute right-1.5 top-1.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-rose-500 px-1 text-[10px] font-bold text-white" aria-hidden="true">{alerts.length}</span>}</>}>
          {({ close }) => (
            <div>
              <p className="px-3 pb-2 pt-1.5 text-sm font-semibold">Needs attention</p>
              {alerts.length === 0 && <p className="px-3 pb-3 text-sm text-muted">You're all caught up.</p>}
              <ul>
                {alerts.map((a) => { const Icon = ALERT_ICON[a.tone] || Info; return (
                  <li key={a.key}>
                    <Link to={a.to} onClick={close} className="flex items-start gap-3 rounded-lg px-3 py-2.5 hover:bg-elevated">
                      <span className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ring-1 ring-inset tone-${a.tone}`}><Icon className="h-4 w-4" aria-hidden="true" /></span>
                      <span className="min-w-0 text-sm"><span className="block font-medium text-ink">{a.title}</span><span className="block text-xs text-muted">{a.amount ? `${money(a.amount)} outstanding past due date` : a.detail}</span></span>
                    </Link>
                  </li>
                ); })}
              </ul>
            </div>
          )}
        </Dropdown>

        <Tooltip label={isDark ? 'Switch to light mode' : 'Switch to dark mode'} side="bottom">
          <button type="button" className="btn-icon" onClick={toggle} aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'} aria-pressed={isDark}>
            {isDark ? <Sun className="h-5 w-5" aria-hidden="true" /> : <Moon className="h-5 w-5" aria-hidden="true" />}
          </button>
        </Tooltip>

        <Dropdown label="Profile menu" buttonClass="ml-0.5 rounded-full" trigger={<Avatar name="Demo Admin" seed={0} size="md" />} panelClass="w-64">
          {({ close }) => (
            <div>
              <div className="px-3 py-2.5"><p className="text-sm font-semibold">Demo Administrator</p><p className="text-xs text-muted">No sign-in in this build — all data is local demo data.</p></div>
              <div className="my-1 border-t border-line" />
              <Link to="/settings" onClick={close} className="flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm hover:bg-elevated"><Settings className="h-4 w-4 text-muted" aria-hidden="true" />Settings</Link>
            </div>
          )}
        </Dropdown>
      </div>
    </header>
  );
}
