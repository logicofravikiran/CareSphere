import { useEffect } from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import { X } from 'lucide-react';
import Logo from '../common/Brand';
import { Tooltip } from '../common/Tooltip';
import { NAV_GROUPS } from '../../config/navigation';
import { DATA_MODE } from '../../services/provider';

/**
 * Desktop (lg+): fixed rail, expanded (16rem) or collapsed to icons (4.5rem) with tooltips.
 * Below lg: an off-canvas drawer opened from the navbar.
 */
export default function Sidebar({ collapsed, mobileOpen, onCloseMobile, isDesktop }) {
  const { pathname } = useLocation();
  useEffect(() => { onCloseMobile(); }, [pathname]); // eslint-disable-line react-hooks/exhaustive-deps
  const slim = collapsed && isDesktop;

  return (
    <>
      {mobileOpen && !isDesktop && <div className="no-print anim-fade fixed inset-0 z-30 bg-slate-900/50" onClick={onCloseMobile} aria-hidden="true" />}
      <aside id="app-sidebar" aria-label="Primary"
        className={`no-print fixed inset-y-0 left-0 z-40 flex flex-col border-r border-line bg-surface transition-[width,transform] duration-200 ease-out ${slim ? 'w-[4.5rem]' : 'w-64'} ${isDesktop || mobileOpen ? 'translate-x-0' : '-translate-x-full'}`}
        {...(!isDesktop && !mobileOpen ? { inert: '' } : {})}>
        <div className={`flex h-16 shrink-0 items-center border-b border-line ${slim ? 'justify-center' : 'justify-between px-4'}`}>
          <Logo collapsed={slim} />
          {!isDesktop && <button type="button" className="btn-icon" onClick={onCloseMobile} aria-label="Close navigation"><X className="h-5 w-5" aria-hidden="true" /></button>}
        </div>

        <nav className="scroll-thin flex-1 overflow-y-auto overflow-x-hidden px-3 py-4" aria-label="Modules">
          {NAV_GROUPS.map((g, gi) => (
            <div key={g.label} className={gi ? 'mt-5' : ''}>
              {slim ? (gi > 0 && <div className="mx-3 mb-3 border-t border-line" role="presentation" />) : <p className="eyebrow mb-1.5 px-3">{g.label}</p>}
              <ul className="space-y-0.5">
                {g.items.map((it) => (
                  <li key={it.to}>
                    <Tooltip label={it.label} side="right" className={slim ? 'w-full' : 'hidden'}>
                      <NavItem item={it} slim />
                    </Tooltip>
                    {!slim && <NavItem item={it} />}
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </nav>

        {!slim && (
          <div className="border-t border-line p-3">
            <div className="rounded-lg bg-elevated px-3 py-2.5 text-xs text-muted">
              <p className="font-medium text-ink">{DATA_MODE === 'local' ? 'Demo mode' : 'API mode'}</p>
              <p className="mt-0.5">{DATA_MODE === 'local' ? 'Fictional data saved in this browser.' : 'Connected to configured backend.'}</p>
            </div>
          </div>
        )}
      </aside>
    </>
  );
}

function NavItem({ item, slim = false }) {
  const Icon = item.icon;
  return (
    <NavLink to={item.to} end={item.end} aria-label={slim ? item.label : undefined}
      className={({ isActive }) => `group flex items-center gap-3 rounded-lg py-2 text-sm font-medium transition-colors ${slim ? 'w-full justify-center px-0' : 'px-3'} ${isActive ? 'bg-brand-soft text-brand-text' : 'text-muted hover:bg-elevated hover:text-ink'}`}>
      <Icon className="h-[18px] w-[18px] shrink-0" aria-hidden="true" />
      {!slim && <span className="truncate">{item.label}</span>}
    </NavLink>
  );
}
