import { useEffect, useId, useRef } from 'react';
import { createPortal } from 'react-dom';
import { X } from 'lucide-react';
import { useConfirm } from '../../context/ConfirmContext';

// Only the top-most overlay reacts to Escape / Tab; body scroll is locked while any overlay is open.
const stack = [];
const FOCUSABLE = 'a[href],button:not([disabled]),textarea:not([disabled]),input:not([disabled]),select:not([disabled]),[tabindex]:not([tabindex="-1"])';

function useOverlay(open, onRequestClose, ref) {
  const closeRef = useRef(onRequestClose);
  closeRef.current = onRequestClose;
  useEffect(() => {
    if (!open) return undefined;
    const token = {};
    stack.push(token);
    const previouslyFocused = document.activeElement;
    document.body.style.overflow = 'hidden';
    const el = ref.current;
    const t = window.setTimeout(() => { (el?.querySelector('[data-autofocus]') || el?.querySelector('input:not([type=hidden]),select,textarea') || el)?.focus?.(); }, 30);
    const onKey = (e) => {
      if (stack[stack.length - 1] !== token) return;
      if (e.key === 'Escape') { e.preventDefault(); closeRef.current(); return; }
      if (e.key !== 'Tab' || !el) return;
      const f = [...el.querySelectorAll(FOCUSABLE)].filter((x) => x.offsetParent !== null);
      if (!f.length) { e.preventDefault(); return; }
      const first = f[0]; const last = f[f.length - 1];
      if (e.shiftKey && (document.activeElement === first || document.activeElement === el)) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    };
    document.addEventListener('keydown', onKey);
    return () => {
      window.clearTimeout(t);
      document.removeEventListener('keydown', onKey);
      stack.splice(stack.indexOf(token), 1);
      if (!stack.length) document.body.style.overflow = '';
      if (previouslyFocused && document.contains(previouslyFocused)) previouslyFocused.focus?.();
    };
  }, [open, ref]);
}

function useRequestClose(onClose, dirty) {
  const confirm = useConfirm();
  return async () => {
    if (dirty) {
      const ok = await confirm({ title: 'Discard unsaved changes?', message: 'Your changes have not been saved and will be lost.', confirmLabel: 'Discard', cancelLabel: 'Keep editing', tone: 'danger' });
      if (!ok) return;
    }
    onClose();
  };
}

const CloseBtn = ({ onClick }) => (
  <button type="button" onClick={onClick} className="btn-icon -mr-2" aria-label="Close dialog"><X className="h-5 w-5" aria-hidden="true" /></button>
);

const DRAWER_W = { md: 'sm:max-w-md', lg: 'sm:max-w-lg', xl: 'sm:max-w-2xl' };

/** Right-side drawer for quick edits and short forms. */
export function Drawer({ open, onClose, title, subtitle, children, footer, width = 'lg', dirty = false }) {
  const ref = useRef(null);
  const titleId = useId();
  const requestClose = useRequestClose(onClose, dirty);
  useOverlay(open, requestClose, ref);
  if (!open) return null;
  return createPortal(
    <div className="no-print fixed inset-0 z-50 flex justify-end">
      <div className="anim-fade absolute inset-0 bg-slate-900/50" onClick={requestClose} aria-hidden="true" />
      <section ref={ref} role="dialog" aria-modal="true" aria-labelledby={titleId} tabIndex={-1}
        className={`anim-drawer relative flex h-full w-full ${DRAWER_W[width]} flex-col border-l border-line bg-surface shadow-pop focus:outline-none`}>
        <header className="flex items-start justify-between gap-3 border-b border-line px-5 py-4">
          <div className="min-w-0">
            <h2 id={titleId} className="truncate text-lg">{title}</h2>
            {subtitle && <p className="mt-0.5 text-sm text-muted">{subtitle}</p>}
          </div>
          <CloseBtn onClick={requestClose} />
        </header>
        <div className="scroll-thin flex-1 overflow-y-auto px-5 py-5">{children}</div>
        {footer && <footer className="flex flex-wrap items-center justify-end gap-2 border-t border-line bg-surface px-5 py-3">{footer}</footer>}
      </section>
    </div>,
    document.body,
  );
}

const MODAL_W = { sm: 'max-w-sm', md: 'max-w-md', lg: 'max-w-lg', xl: 'max-w-2xl' };

/** Centered dialog for short confirmations / small forms. */
export function Modal({ open, onClose, title, subtitle, children, footer, size = 'md', dirty = false }) {
  const ref = useRef(null);
  const titleId = useId();
  const requestClose = useRequestClose(onClose, dirty);
  useOverlay(open, requestClose, ref);
  if (!open) return null;
  return createPortal(
    <div className="no-print fixed inset-0 z-[60] flex items-end justify-center p-0 sm:items-center sm:p-4">
      <div className="anim-fade absolute inset-0 bg-slate-900/50" onClick={requestClose} aria-hidden="true" />
      <section ref={ref} role="dialog" aria-modal="true" aria-labelledby={titleId} tabIndex={-1}
        className={`anim-pop relative flex max-h-[92vh] w-full ${MODAL_W[size]} flex-col rounded-t-2xl border border-line bg-surface shadow-pop focus:outline-none sm:rounded-2xl`}>
        <header className="flex items-start justify-between gap-3 px-5 pb-2 pt-5">
          <div className="min-w-0">
            <h2 id={titleId} className="text-lg">{title}</h2>
            {subtitle && <p className="mt-0.5 text-sm text-muted">{subtitle}</p>}
          </div>
          <CloseBtn onClick={requestClose} />
        </header>
        <div className="scroll-thin flex-1 overflow-y-auto px-5 py-3">{children}</div>
        {footer && <footer className="flex flex-wrap items-center justify-end gap-2 px-5 pb-5 pt-3">{footer}</footer>}
      </section>
    </div>,
    document.body,
  );
}
