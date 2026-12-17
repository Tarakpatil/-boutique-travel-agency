import type { ReactNode } from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from './AuthContext';

export function ProtectedRoute({ children }: { children: ReactNode }) {
  const { status } = useAuth();
  const location = useLocation();

  if (status === 'loading') return <div role="status">Checking your session…</div>;
  if (status === 'guest') {
    return <Navigate to="/login" replace state={{ returnTo: `${location.pathname}${location.search}` }} />;
  }
  return <>{children}</>;
}

export function RoleRoute({ role, children }: { role: 'ADMIN' | 'CUSTOMER'; children: ReactNode }) {
  const { user } = useAuth();
  if (user?.role !== role) return <Navigate to="/403" replace />;
  return <>{children}</>;
}
