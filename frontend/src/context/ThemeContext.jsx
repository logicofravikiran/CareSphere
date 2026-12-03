import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { prefs } from '../utils/storage';

const ThemeCtx = createContext(null);
const mq = () => (typeof window !== 'undefined' && window.matchMedia ? window.matchMedia('(prefers-color-scheme: dark)') : null);

export function ThemeProvider({ children }) {
  const [preference, setPreference] = useState(() => prefs.get('theme', 'light')); // light | dark | system
  const [systemDark, setSystemDark] = useState(() => !!mq()?.matches);

  useEffect(() => {
    const m = mq(); if (!m) return undefined;
    const on = (e) => setSystemDark(e.matches);
    m.addEventListener('change', on);
    return () => m.removeEventListener('change', on);
  }, []);

  const resolved = preference === 'system' ? (systemDark ? 'dark' : 'light') : preference;
  useEffect(() => { document.documentElement.classList.toggle('dark', resolved === 'dark'); }, [resolved]);

  const setTheme = useCallback((next) => {
    const root = document.documentElement;
    root.classList.add('theme-transition'); // smooth colour fade, removed right after
    setPreference(next);
    prefs.set('theme', next);
    window.setTimeout(() => root.classList.remove('theme-transition'), 350);
  }, []);

  const value = useMemo(() => ({
    preference, resolved, isDark: resolved === 'dark', setTheme,
    toggle: () => setTheme(resolved === 'dark' ? 'light' : 'dark'),
  }), [preference, resolved, setTheme]);

  return <ThemeCtx.Provider value={value}>{children}</ThemeCtx.Provider>;
}

export const useTheme = () => useContext(ThemeCtx);
