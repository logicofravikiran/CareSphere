import { createContext, useCallback, useContext, useState } from 'react';
import ConfirmDialog from '../components/dialogs/ConfirmDialog';

const ConfirmCtx = createContext(null);

/** `const confirm = useConfirm(); if (await confirm({ title, message, tone: 'danger' })) ...` */
export function ConfirmProvider({ children }) {
  const [state, setState] = useState(null);
  const confirm = useCallback((opts) => new Promise((resolve) => setState({ ...opts, resolve })), []);
  const close = (value) => { state?.resolve(value); setState(null); };
  return (
    <ConfirmCtx.Provider value={confirm}>
      {children}
      {state && <ConfirmDialog {...state} onConfirm={() => close(true)} onCancel={() => close(false)} />}
    </ConfirmCtx.Provider>
  );
}

export const useConfirm = () => useContext(ConfirmCtx);
