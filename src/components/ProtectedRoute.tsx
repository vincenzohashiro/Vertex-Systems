import type { ReactNode } from 'react'
import { Navigate, Outlet, useLocation } from 'react-router-dom'
import { useAuth } from '../lib/AuthContext'
import TwoStepGate from './TwoStepGate'

function FullPage({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-dvh items-center justify-center bg-slate-50 px-4 text-sm text-slate-500 dark:bg-slate-950 dark:text-slate-400">
      {children}
    </div>
  )
}

export default function ProtectedRoute() {
  const { user, loading, configured, member, accessError, recheckAccess, signOut, mfa } = useAuth()
  const location = useLocation()

  if (!configured) return <Outlet />
  if (loading) return <FullPage>Loading...</FullPage>
  if (!user) return <Navigate to="/systems/crm/login" replace state={{ from: location.pathname }} />
  // The database also refuses CRM data to sessions without the code (0008).
  if (member?.status === 'approved') return mfa === 'ok' ? <Outlet /> : <TwoStepGate />
  if (!member && !accessError) return <FullPage>Checking access...</FullPage>

  return (
    <FullPage>
      <div className="w-full max-w-sm rounded-xl border border-slate-200 bg-white p-8 text-center shadow-lg shadow-slate-900/5 dark:border-slate-800 dark:bg-slate-900">
        <h1 className="font-display text-lg font-bold text-slate-900 dark:text-slate-100">
          {accessError ? "Couldn't check your access" : 'Waiting for approval'}
        </h1>
        <p className="mt-2">
          {accessError ??
            `Your account (${user.email}) is registered. Ask an admin to approve it on the Team page, then check again.`}
        </p>
        <div className="mt-6 flex justify-center gap-2">
          <button
            onClick={() => void recheckAccess()}
            className="rounded-lg bg-blue-600 px-4 py-2 font-medium text-white hover:bg-blue-500"
          >
            Check again
          </button>
          <button
            onClick={() => void signOut()}
            className="rounded-lg border border-slate-300 px-4 py-2 font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
          >
            Sign out
          </button>
        </div>
      </div>
    </FullPage>
  )
}
