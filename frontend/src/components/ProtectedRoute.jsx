import { Loader2 } from 'lucide-react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function ProtectedRoute({ children }) {
  const { isAuthenticated, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div className="flex min-h-[calc(100vh-72px)] items-center justify-center bg-[#F8F6F1] p-6">
        <div className="flex items-center gap-3 rounded-xl border border-[#E8E0D5] bg-white px-5 py-4 text-sm font-medium text-[#29236F] shadow-2xs">
          <Loader2 className="h-5 w-5 animate-spin text-[#D58218]" />
          <span>Verifying student session...</span>
        </div>
      </div>
    );
  }

  if (!isAuthenticated) {
    return (
      <Navigate
        to="/login"
        state={{ from: `${location.pathname}${location.search}` }}
        replace
      />
    );
  }

  return children;
}
