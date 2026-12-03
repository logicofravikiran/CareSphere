import { useEffect, useRef } from 'react';
import { useBlocker } from 'react-router-dom';
import { useConfirm } from '../context/ConfirmContext';

/**
 * Warns before leaving a page with unsaved changes (in-app navigation + tab close).
 * @param {() => boolean} isDirty  called at navigation time, so it always sees the latest values.
 */
export function useUnsavedGuard(isDirty) {
  const confirm = useConfirm();
  const ref = useRef(isDirty);
  ref.current = isDirty;

  const blocker = useBlocker(({ currentLocation, nextLocation }) => ref.current() && currentLocation.pathname !== nextLocation.pathname);

  useEffect(() => {
    if (blocker.state !== 'blocked') return undefined;
    let alive = true;
    confirm({
      title: 'Discard unsaved changes?', message: 'You have changes that haven\'t been saved. If you leave now they will be lost.',
      confirmLabel: 'Discard changes', cancelLabel: 'Keep editing', tone: 'danger',
    }).then((ok) => { if (alive) (ok ? blocker.proceed() : blocker.reset()); });
    return () => { alive = false; };
  }, [blocker, confirm]);

  useEffect(() => {
    const handler = (e) => { if (ref.current()) { e.preventDefault(); e.returnValue = ''; } };
    window.addEventListener('beforeunload', handler);
    return () => window.removeEventListener('beforeunload', handler);
  }, []);
}
