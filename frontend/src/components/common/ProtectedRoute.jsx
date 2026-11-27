import { Navigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext.jsx';
import { RefreshCw } from 'lucide-react';

export function StudentRoute({ children }) {
  const { isStudentLoading, isStudent, studentUser } = useAuth();

  if (isStudentLoading) {
    return (
      <div className="min-h-[50vh] flex flex-col items-center justify-center text-muted">
        <RefreshCw size={24} className="animate-spin text-accent-600 mb-2" />
        <span className="text-xs">Authenticating student session...</span>
      </div>
    );
  }

  if (!isStudent || !studentUser) {
    return <Navigate to="/login" replace />;
  }

  return children;
}

export function AdminRoute({ children }) {
  const { isAdminLoading, isAdmin, adminUser } = useAuth();

  if (isAdminLoading) {
    return (
      <div className="min-h-screen bg-navy-950 flex flex-col items-center justify-center text-slate-300">
        <RefreshCw size={24} className="animate-spin text-accent-400 mb-2" />
        <span className="text-xs">Authenticating administrator portal...</span>
      </div>
    );
  }

  if (!isAdmin || !adminUser) {
    return <Navigate to="/secure-admin-portal" replace />;
  }

  return children;
}
