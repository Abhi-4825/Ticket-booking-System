import type { ReactNode } from 'react';
import { Link, Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

interface ProtectedRouteProps {
  children: ReactNode;
  requiredRole?: 'admin' | 'user';
}

export function ProtectedRoute({ children, requiredRole }: ProtectedRouteProps) {
  const { isAuthenticated, isInitializing, user } = useAuth();
  const location = useLocation();

  if (isInitializing) {
    return (
      <main className="min-h-screen flex items-center justify-center bg-light-surface text-light-on-surface-variant font-body text-body-md">
        Loading...
      </main>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  if (requiredRole && user?.role !== requiredRole) {
    return (
      <main className="min-h-screen flex items-center justify-center px-4 py-12 bg-light-surface">
        <section
          role="alert"
          className="w-full max-w-md bg-light-surface-container-lowest border border-light-outline-variant rounded-lg p-6 sm:p-8 shadow-sm text-center flex flex-col items-center gap-4"
        >
          <span className="w-11 h-11 rounded-full bg-light-error-container text-light-on-error-container flex items-center justify-center">
            <span className="material-symbols-outlined text-[22px]" aria-hidden="true">
              lock
            </span>
          </span>
          <div className="flex flex-col gap-1">
            <h1 className="font-headline text-headline-md text-light-on-surface">
              Admin access required
            </h1>
            <p className="font-body text-body-md text-light-on-surface-variant">
              Your account does not have permission to view the Admin Console.
            </p>
          </div>
          <Link
            to="/events"
            className="inline-flex items-center justify-center px-4 py-2.5 rounded bg-light-primary text-light-on-primary hover:bg-light-primary-container font-label text-label-lg transition-colors duration-state-change"
          >
            Back to Explore Events
          </Link>
        </section>
      </main>
    );
  }

  return <>{children}</>;
}
