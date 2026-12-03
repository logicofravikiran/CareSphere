import { useEffect } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { Pencil, Printer, ClipboardList, User } from 'lucide-react';
import PageHeader from '../../components/common/PageHeader';
import { NotFoundCard } from '../../components/common/Layout';
import PrescriptionPreview from '../../features/prescriptions/PrescriptionPreview';
import { useData } from '../../context/DataContext';
import { useCrumb } from '../../context/BreadcrumbContext';
import { idLabel } from '../../utils/format';

export default function PrescriptionDetailPage() {
  const { id } = useParams();
  const { L } = useData();
  const [params, setParams] = useSearchParams();
  const rx = L.prescription.get(Number(id));
  useCrumb(rx ? idLabel('prescriptions', rx.prescription_id) : null);
  useEffect(() => {
    if (rx && params.get('print')) { setParams({}, { replace: true }); setTimeout(() => window.print(), 300); }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [rx?.prescription_id]);
  if (!rx) return <NotFoundCard what="Prescription" backTo="/prescriptions" backLabel="Back to prescriptions" />;
  const c = L.rxCtx(rx);
  return (
    <>
      <PageHeader title={`Prescription ${idLabel('prescriptions', rx.prescription_id)}`} subtitle="Print-ready layout below. Sidebar, navbar and buttons are hidden when printing."
        actions={<>
          {c.patient && <Link className="btn btn-secondary" to={`/patients/${c.patient.patient_id}?tab=prescriptions`}><User className="h-4 w-4" aria-hidden="true" />Patient</Link>}
          {c.record && <Link className="btn btn-secondary" to={`/medical-records/${c.record.record_id}`}><ClipboardList className="h-4 w-4" aria-hidden="true" />Record</Link>}
          <Link className="btn btn-secondary" to={`/prescriptions/${rx.prescription_id}/edit`}><Pencil className="h-4 w-4" aria-hidden="true" />Edit</Link>
          <button className="btn btn-primary" onClick={() => window.print()}><Printer className="h-4 w-4" aria-hidden="true" />Print</button>
        </>} />
      <PrescriptionPreview rx={rx} />
    </>
  );
}
