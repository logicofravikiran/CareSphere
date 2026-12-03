import { Link } from 'react-router-dom';
import { Compass } from 'lucide-react';
import { EmptyState } from '../components/common/States';

export default function NotFoundPage() {
  return <EmptyState icon={Compass} title="Page not found" message="That address doesn't match any CareSphere page." action={<Link to="/" className="btn btn-primary">Go to dashboard</Link>} className="mt-10" />;
}
