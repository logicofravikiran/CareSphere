import { useCallback, useRef, useState } from 'react';
import { ValidationError } from '../utils/validators';

/**
 * Tiny form state helper. Validation rules live in the domain services; this hook just holds
 * values, maps a thrown ValidationError onto fields, tracks "dirty" and the saving state.
 */
export function useForm(initial) {
  const initialRef = useRef(initial);
  const valuesRef = useRef(initial);
  const [values, setValuesState] = useState(initial);
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState(null);
  const [saving, setSaving] = useState(false);

  const setValues = useCallback((updater) => {
    const next = typeof updater === 'function' ? updater(valuesRef.current) : updater;
    valuesRef.current = next;
    setValuesState(next);
  }, []);

  const set = useCallback((name, value) => {
    setValues((v) => ({ ...v, [name]: value }));
    setErrors((e) => (e[name] ? { ...e, [name]: undefined } : e));
  }, [setValues]);

  /** Props for form-field components: <TextField label=".." {...form.bind('first_name')} /> */
  const bind = (name) => ({
    name,
    value: values[name] ?? '',
    error: errors[name],
    onChange: (e) => set(name, e && e.target ? (e.target.type === 'checkbox' ? e.target.checked : e.target.value) : e),
  });

  const isDirty = useCallback(() => JSON.stringify(valuesRef.current) !== JSON.stringify(initialRef.current), []);
  const markClean = useCallback(() => { initialRef.current = valuesRef.current; }, []);
  const reset = useCallback((next) => {
    initialRef.current = next; valuesRef.current = next;
    setValuesState(next); setErrors({}); setFormError(null); setSaving(false);
  }, []);

  /** Wrap a save handler: handles saving flag + maps ValidationError to field errors. Returns the result or undefined. */
  const submit = (fn) => async (ev) => {
    ev?.preventDefault?.();
    setSaving(true); setFormError(null);
    try {
      const result = await fn(valuesRef.current);
      markClean();
      return result;
    } catch (e) {
      if (e instanceof ValidationError) { setErrors(e.errors || {}); setFormError(e.message); if (e.itemErrors) setErrors((x) => ({ ...x, itemErrors: e.itemErrors })); }
      else setFormError(e?.message || 'Something went wrong. Please try again.');
      return undefined;
    } finally { setSaving(false); }
  };

  return { values, errors, formError, saving, set, setValues, setErrors, bind, submit, reset, isDirty, markClean, dirty: isDirty() };
}
