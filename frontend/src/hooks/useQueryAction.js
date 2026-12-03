import { useEffect, useRef } from 'react';
import { useSearchParams } from 'react-router-dom';

/**
 * Lets other screens deep-link into a page action, e.g. `/appointments?action=book&patient=4`.
 * Runs `handler(params)` once when `action` matches, then strips the transient params from the URL.
 */
export function useQueryAction(name, handler) {
  const [params, setParams] = useSearchParams();
  const ref = useRef(handler);
  ref.current = handler;
  const action = params.get('action');
  useEffect(() => {
    if (action !== name) return;
    ref.current(params);
    const next = new URLSearchParams(params);
    ['action', 'patient', 'doctor', 'date', 'time', 'bill', 'admission', 'room', 'record', 'appointment'].forEach((k) => next.delete(k));
    setParams(next, { replace: true });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [action, name]);
}
