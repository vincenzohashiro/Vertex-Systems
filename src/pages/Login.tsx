import { useState, type FormEvent } from 'react'
import { useLocation, useNavigate, Navigate, Link } from 'react-router-dom'
import { AuthNotice, takeNotice } from '../components/AuthCard'
import VertexMark from '../components/VertexMark'
import { useAuth } from '../lib/AuthContext'
import { errorMessage } from '../lib/errors'
import { REMEMBER_DAYS } from '../lib/sessionStore'
import { authNotes, FORGOT_PASSWORD_PATH } from '../lib/supabase'

export default function Login() {
  const { user, signIn } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [remember, setRemember] = useState(false)
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [notice] = useState(() => takeNotice(authNotes.notice))

  if (user) {
    const from = (location.state as { from?: string })?.from ?? '/systems/crm'
    return <Navigate to={from} replace />
  }

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    setError('')
    setSubmitting(true)
    try {
      await signIn(email.trim(), password, remember)
      navigate('/systems/crm', { replace: true })
    } catch (err) {
      setError(errorMessage(err))
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="relative flex min-h-dvh items-center justify-center overflow-hidden bg-slate-50 px-4 py-10 dark:bg-slate-950">
      <div
        aria-hidden
        className="pointer-events-none absolute -top-32 left-1/2 h-96 w-[36rem] -translate-x-1/2 rounded-full bg-gradient-to-br from-blue-400/20 via-sky-400/10 to-transparent blur-3xl"
      />
      <div className="relative w-full max-w-sm rounded-2xl border border-slate-200 bg-white p-6 shadow-lg sm:p-8 shadow-slate-900/5 dark:border-slate-800 dark:bg-slate-900">
        <Link to="/" className="mb-6 flex items-center gap-2">
          <VertexMark className="h-9 w-auto" />
          <span className="font-display text-base font-bold text-slate-900 dark:text-slate-100">Vertex Systems</span>
        </Link>
        <h1 className="mb-1 font-display text-lg font-bold text-slate-900 dark:text-slate-100">Sign in</h1>
        <p className="mb-6 text-sm text-slate-500 dark:text-slate-400">Access the CRM dashboard.</p>
        {notice && <AuthNotice>{notice}</AuthNotice>}
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label htmlFor="login-email" className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-400">Email</label>
            <input
              id="login-email"
              autoComplete="username"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 transition-colors focus:border-blue-400 focus:outline-none focus:ring-4 focus:ring-blue-500/10 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
            />
          </div>
          <div>
            <div className="mb-1 flex items-baseline justify-between">
              <label htmlFor="login-password" className="block text-xs font-medium text-slate-600 dark:text-slate-400">Password</label>
              <Link to={FORGOT_PASSWORD_PATH} className="text-xs text-blue-600 hover:underline dark:text-blue-400">
                Forgot password?
              </Link>
            </div>
            <input
              id="login-password"
              autoComplete="current-password"
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 transition-colors focus:border-blue-400 focus:outline-none focus:ring-4 focus:ring-blue-500/10 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
            />
          </div>
          <div className="flex items-start gap-2.5">
            <input
              id="login-remember"
              type="checkbox"
              checked={remember}
              onChange={(e) => setRemember(e.target.checked)}
              className="mt-0.5 h-4 w-4 shrink-0 rounded border-slate-300 accent-blue-600"
            />
            <label htmlFor="login-remember" className="text-sm leading-snug text-slate-700 dark:text-slate-300">
              Keep me signed in
              <span className="block text-xs text-slate-400">
                For {REMEMBER_DAYS} days on this device. Leave it off on a shared computer.
              </span>
            </label>
          </div>
          {error && <p role="alert" className="text-xs text-rose-600 dark:text-rose-400">{error}</p>}
          <button
            type="submit"
            disabled={submitting}
            className="w-full rounded-lg bg-blue-600 py-2 text-sm font-medium text-white shadow-sm shadow-blue-600/20 transition-all hover:bg-blue-500 hover:shadow-md hover:shadow-blue-600/30 disabled:opacity-60 disabled:shadow-none"
          >
            {submitting ? 'Signing in...' : 'Sign in'}
          </button>
        </form>
        <p className="mt-6 text-xs text-slate-400">
          No access yet?{' '}
          <Link to="/systems/crm/register" className="text-blue-600 hover:underline dark:text-blue-400">
            Create an account
          </Link>. An admin has to approve it.
        </p>
      </div>
    </div>
  )
}
