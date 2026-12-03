import { useCallback } from 'react';
import { useToast } from '../context/ToastContext';
import { ValidationError } from '../utils/validators';

/** Runs a domain action, reporting success/failure via toasts. Returns { ok, data }. */
export function useRun() {
  const toast = useToast();
  return useCallback(async (fn, { success } = {}) => {
    try {
      const data = await fn();
      if (success) toast.success(typeof success === 'function' ? success(data) : success);
      return { ok: true, data };
    } catch (e) {
      toast.error(e?.message || 'Something went wrong.', { title: e instanceof ValidationError ? 'That action isn\'t allowed' : 'Something went wrong' });
      return { ok: false, error: e };
    }
  }, [toast]);
}
