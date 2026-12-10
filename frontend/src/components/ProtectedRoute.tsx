import { Navigate, useLocation } from 'react-router-dom';
import { useAuthStore } from '../store/authStore';
import { Logo } from './Logo';

interface ProtectedRouteProps {
  children: React.ReactNode;
}

export function ProtectedRoute({ children }: ProtectedRouteProps) {
  const { user, session, initialized, loading } = useAuthStore();
  const location = useLocation();

  if (!initialized || loading) {
    return (
      <div className="min-h-[70vh] flex flex-col items-center justify-center bg-cream px-4">
        <div className="bg-white rounded-2xl border border-beige p-8 shadow-card flex flex-col items-center gap-4 text-center max-w-sm w-full">
          <Logo />
          <div className="w-8 h-8 border-2 border-beige border-t-walnut rounded-full animate-spin" />
          <p className="text-xs uppercase tracking-[0.16em] text-walnut font-medium">
            Verifying Customer Session...
          </p>
        </div>
      </div>
    );
  }

  if (!user || !session) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  return <>{children}</>;
}
