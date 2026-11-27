import { SearchX } from 'lucide-react';
import PlaceholderPage from '../components/common/PlaceholderPage.jsx';

export default function NotFoundPage() {
  return (
    <PlaceholderPage
      icon={SearchX}
      title="Page not found"
      description="The page you are looking for does not exist or has been moved."
    />
  );
}
