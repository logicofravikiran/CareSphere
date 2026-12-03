import { createContext, useCallback, useContext, useMemo, useRef, useState } from 'react';
import { CheckCircle2, XCircle, AlertTriangle, Info, X } from 'lucide-react';

const ToastCtx = createContext(null);

const STYLE = {
  success: { icon: CheckCircle2, cls: 'text-emerald-600 dark:text-emerald-400' },
  error: { icon: XCircle, cls: 'text-rose-600 dark:text-rose-400' },
  warning: { icon: AlertTriangle, cls: 'text-amber-600 dark:text-amber-400' },
  info: { icon: Info, cls: 'text-sky-600 dark:text-sky-400' },
};

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);
  const uid = useRef(0);

  const dismiss = useCallback((id) => setToasts((t) => t.filter((x) => x.id !== id)), []);
  const push = useCallback((type, message, { title, duration } = {}) => {
    const id = ++uid.current;
    setToasts((t) => [...t.slice(-3), { id, type, message, title }]);
    window.setTimeout(() => dismiss(id), duration ?? (type === 'error' ? 7000 : 4200));
    return id;
  }, [dismiss]);

  const api = useMemo(() => ({
    push, dismiss,
    success: (m, o) => push('success', m, o),
    error: (m, o) => push('error', m, o),
    warning: (m, o) => push('warning', m, o),
    info: (m, o) => push('info', m, o),
  }), [push, dismiss]);

  return (
    <ToastCtx.Provider value={api}>
      {children}
      <div className="no-print pointer-events-none fixed inset-x-0 bottom-0 z-[100] flex flex-col items-center gap-2 p-4 sm:inset-x-auto sm:right-0 sm:items-end" aria-live="polite" aria-atomic="false">
        {toasts.map((t) => {
          const { icon: Icon, cls } = STYLE[t.type];
          return (
            <div key={t.id} role={t.type === 'error' ? 'alert' : 'status'} className="anim-pop pointer-events-auto flex w-full max-w-sm items-start gap-3 rounded-xl border border-line bg-surface p-3.5 shadow-pop">
              <Icon className={`mt-0.5 h-5 w-5 shrink-0 ${cls}`} aria-hidden="true" />
              <div className="min-w-0 flex-1 text-sm">
                {t.title && <p className="font-semibold text-ink">{t.title}</p>}
                <p className="text-ink/90">{t.message}</p>
              </div>
              <button type="button" onClick={() => dismiss(t.id)} className="rounded p-0.5 text-muted hover:text-ink" aria-label="Dismiss notification"><X className="h-4 w-4" /></button>
            </div>
          );
        })}
      </div>
    </ToastCtx.Provider>
  );
}

export const useToast = () => useContext(ToastCtx);
