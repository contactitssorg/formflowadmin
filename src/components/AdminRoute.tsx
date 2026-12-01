import { Navigate, Outlet } from 'react-router-dom';
import { ShieldAlert } from 'lucide-react';
import { useAdminAuth } from '../context/AdminAuth';
import { Spinner } from './ui';

export default function AdminRoute() {
  const { session, loading, isAdmin, signOut } = useAdminAuth();

  if (loading) return <Spinner />;
  if (!session) return <Navigate to="/login" replace />;
  if (isAdmin === null) return <Spinner />;

  if (!isAdmin) {
    return (
      <div className="flex min-h-screen items-center justify-center p-4">
        <div className="card max-w-md p-8 text-center">
          <ShieldAlert className="mx-auto mb-3 h-12 w-12 text-danger" />
          <h1 className="text-xl font-bold">Access Denied</h1>
          <p className="mt-2 text-sm text-ink-muted">Super Admin privileges required.</p>
          <button className="btn-primary mt-6" onClick={signOut}>Sign out</button>
        </div>
      </div>
    );
  }
  return <Outlet />;
}
