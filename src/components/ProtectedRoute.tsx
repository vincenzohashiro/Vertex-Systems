import { Navigate, Outlet, useLocation } from 'react-router-dom'
import { useAuth } from '../lib/AuthContext'

export default function ProtectedRoute() {
  const { user, loading, configured, teamStatus, signOut } = useAuth()
  const location = useLocation()

  if (!configured) {
    return <Outlet />
  }

  if (loading) {
    return (
      <div className="flex h-screen items-center justify-center bg-slate-50 text-sm text-slate-400 dark:bg-slate-950">
        Loading...
      </div>
    )
  }

  if (!user) {
    return <Navigate to="/systems/crm/login" replace state={{ from: location.pathname }} />
  }

  // A session exists but we haven't resolved their team_members row yet.
  if (teamStatus === null) {
    return (
      <div className="flex h-screen items-center justify-center bg-slate-50 text-sm text-slate-400 dark:bg-slate-950">
        Checking access...
      </div>
    )
  }

  if (teamStatus === 'pending') {
    return (
      <div className="flex h-screen items-center justify-center bg-slate-50 px-4 dark:bg-slate-950">
        <div className="w-full max-w-sm rounded-xl border border-slate-200 bg-white p-8 text-center shadow-lg shadow-slate-900/5 dark:border-slate-800 dark:bg-slate-900">
          <h1 className="font-display text-lg font-bold text-slate-900 dark:text-slate-100">Pending approval</h1>
          <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">
            Your account ({user.email}) is registered but hasn't been approved for CRM access yet. Ask an existing
            team member to approve you from the Team page.
          </p>
          <button
            onClick={() => signOut()}
            className="mt-6 rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-900"
          >
            Sign out
          </button>
        </div>
      </div>
    )
  }

  return <Outlet />
}
