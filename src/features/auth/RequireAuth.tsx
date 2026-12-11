import { Navigate, Outlet } from 'react-router'
import { useAuth } from './auth-context'

export function RequireAuth() {
  const { status } = useAuth()
  if (status === 'loading') {
    return <p className="p-6 text-sm text-slate-600" role="status">Loading…</p>
  }
  if (status !== 'ready') return <Navigate to="/sign-in" replace />
  return <Outlet />
}
