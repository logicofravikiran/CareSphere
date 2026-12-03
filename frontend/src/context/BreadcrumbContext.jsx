import { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { useLocation } from 'react-router-dom';

const Ctx = createContext({ labels: {}, setLabel: () => {} });

export function BreadcrumbProvider({ children }) {
  const [labels, setLabels] = useState({});
  const value = useMemo(() => ({ labels, setLabel: (path, label) => setLabels((l) => (l[path] === label ? l : { ...l, [path]: label })) }), [labels]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export const useBreadcrumbs = () => useContext(Ctx);

/** Detail pages call `useCrumb(patientName)` so the navbar shows "Patients › Riya Sharma". */
export function useCrumb(label) {
  const { setLabel } = useContext(Ctx);
  const { pathname } = useLocation();
  useEffect(() => { if (label) setLabel(pathname, label); }, [label, pathname, setLabel]);
}
