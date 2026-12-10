import { Link, Navigate, useLocation } from 'react-router-dom';
import { ShieldAlert, ArrowLeft } from 'lucide-react';
import { useAuthStore } from '../store/authStore';
import { Logo } from './Logo';

interface AdminRouteProps {
  children: React.ReactNode;
}

export function AdminRoute({ children }: AdminRouteProps) {
  const { user, session, role, initialized, loading } = useAuthStore();
  const location = useLocation();

  if (!initialized || loading) {
    return (
      <div className="min-h-[70vh] flex flex-col items-center justify-center bg-cream px-4">
        <div className="bg-white rounded-2xl border border-beige p-8 shadow-card flex flex-col items-center gap-4 text-center max-w-sm w-full">
          <Logo />
          <div className="w-8 h-8 border-2 border-beige border-t-walnut rounded-full animate-spin" />
          <p className="text-xs uppercase tracking-[0.16em] text-walnut font-medium">
            Verifying Administrator Access...
          </p>
        </div>
      </div>
    );
  }

  if (!user || !session) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  if (role !== 'admin') {
    return (
      <section className="section-padding bg-cream min-h-[70vh] flex items-center">
        <div className="editorial-container">
          <div className="max-w-lg mx-auto bg-white rounded-2xl border border-beige p-8 sm:p-12 text-center shadow-card space-y-5">
            <div className="w-14 h-14 rounded-full bg-red-50 border border-red-200 text-red-700 flex items-center justify-center mx-auto">
              <ShieldAlert className="w-7 h-7" />
            </div>
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-red-700">
              403 — Access Restricted
            </p>
            <h1 className="font-serif text-3xl font-semibold text-chocolate">
              Administrator Access Required
            </h1>
            <p className="text-sm text-chocolate/75 leading-relaxed">
              This area is restricted to authorized MSP FURNITURES administrators. Customer
              accounts cannot access store management tools.
            </p>
            <div className="flex flex-wrap justify-center gap-3 pt-2">
              <Link
                to="/shop"
                className="inline-flex items-center gap-2 px-6 py-3 rounded-md bg-walnut hover:bg-chocolate text-cream text-sm font-medium transition-colors"
              >
                <ArrowLeft className="w-4 h-4" />
                <span>Return to Shop</span>
              </Link>
              <Link
                to="/profile"
                className="inline-flex items-center gap-2 px-6 py-3 rounded-md border border-walnut/30 hover:bg-cream text-chocolate text-sm font-medium transition-colors"
              >
                <span>My Account</span>
              </Link>
            </div>
          </div>
        </div>
      </section>
    );
  }

  return <>{children}</>;
}
