import { Suspense, useCallback, useState } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import Sidebar from './Sidebar';
import Navbar from './Navbar';
import { PageSkeleton, ErrorState } from '../common/States';
import { useData } from '../../context/DataContext';
import { useMediaQuery } from '../../hooks/useMediaQuery';
import { prefs } from '../../utils/storage';

export default function AppShell() {
  const { ready, error, reload } = useData();
  const { pathname } = useLocation();
  const isDesktop = useMediaQuery('(min-width: 1024px)');
  const [collapsed, setCollapsed] = useState(() => !!prefs.get('sidebarCollapsed', false));
  const [mobileOpen, setMobileOpen] = useState(false);

  const toggle = () => {
    if (isDesktop) setCollapsed((c) => { prefs.set('sidebarCollapsed', !c); return !c; });
    else setMobileOpen((o) => !o);
  };
  const closeMobile = useCallback(() => setMobileOpen(false), []);

  return (
    <div className="min-h-screen bg-bg">
      <a href="#main" className="sr-only z-[200] rounded-lg bg-brand px-4 py-2 text-brand-fg focus:not-sr-only focus:fixed focus:left-4 focus:top-4">Skip to main content</a>
      <Sidebar collapsed={collapsed} mobileOpen={mobileOpen} onCloseMobile={closeMobile} isDesktop={isDesktop} />
      <div className={`transition-[padding] duration-200 ease-out ${collapsed ? 'lg:pl-[4.5rem]' : 'lg:pl-64'}`}>
        <Navbar onToggleSidebar={toggle} isDesktop={isDesktop} collapsed={collapsed} />
        <main id="main" tabIndex={-1} className="mx-auto w-full max-w-[1500px] px-4 py-6 outline-none sm:px-6 lg:px-8">
          {error && !ready ? <ErrorState title="CareSphere couldn't load its data" message={error.message} onRetry={reload} />
            : !ready ? <PageSkeleton />
              : <Suspense fallback={<PageSkeleton />} key={pathname.split('/')[1] || 'home'}><Outlet /></Suspense>}
        </main>
      </div>
    </div>
  );
}
