import { useState, type FormEvent } from 'react'
import { Link, Navigate, useLocation } from 'react-router-dom'
import VertexMark from '../components/VertexMark'
import { useAuth } from '../lib/AuthContext'
import { errorMessage } from '../lib/errors'
import { MIN_PASSWORD_LENGTH, passwordProblem } from '../lib/password'

const inputClass =
  'w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 transition-colors focus:border-blue-400 focus:outline-none focus:ring-4 focus:ring-blue-500/10 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200'

// Public, but approval-gated: anyone can submit this form, but a fresh
// account gets zero CRM access until an admin approves it
// (see 0003_employee_access.sql and the Team page).
export default function Register() {
  const { user, signUp } = useAuth()
  const location = useLocation()
  const [fullName, setFullName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [done, setDone] = useState<{ needsEmailConfirmation: boolean } | null>(null)

  if (user) {
    const from = (location.state as { from?: string })?.from ?? '/systems/crm'
    return <Navigate to={from} replace />
  }

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    setError('')
    const problem = passwordProblem(password, email, fullName)
    if (problem) {
      setError(problem)
      return
    }
    if (password !== confirm) {
      setError('Passwords do not match.')
      return
    }
    setSubmitting(true)
    try {
      const result = await signUp(fullName.trim(), email.trim(), password)
      setDone(result)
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

        {done ? (
          <>
            <h1 className="mb-1 font-display text-lg font-bold text-slate-900 dark:text-slate-100">Account created</h1>
            <p className="mt-2 text-sm leading-relaxed text-slate-500 dark:text-slate-400">
              {done.needsEmailConfirmation
                ? 'Check your email to confirm the account, then sign in. An admin needs to approve you before the CRM shows any data.'
                : "You're signed up. An admin needs to approve you before the CRM shows any data."}
            </p>
            <Link
              to="/systems/crm/login"
              className="mt-6 inline-flex w-full items-center justify-center rounded-lg bg-blue-600 py-2 text-sm font-medium text-white shadow-sm shadow-blue-600/20 transition-all hover:bg-blue-500 hover:shadow-md hover:shadow-blue-600/30"
            >
              Go to sign in
            </Link>
          </>
        ) : (
          <>
            <h1 className="mb-1 font-display text-lg font-bold text-slate-900 dark:text-slate-100">Create an account</h1>
            <p className="mb-6 text-sm text-slate-500 dark:text-slate-400">
              Request CRM access. An admin approves new accounts before they can see any data.
            </p>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label htmlFor="reg-name" className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-400">Full name</label>
                <input
                  id="reg-name"
                  type="text"
                  required
                  maxLength={80}
                  autoComplete="name"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  className={inputClass}
                />
              </div>
              <div>
                <label htmlFor="reg-email" className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-400">Email</label>
                <input id="reg-email" autoComplete="username" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} className={inputClass} />
              </div>
              <div>
                <label htmlFor="reg-password" className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-400">Password</label>
                <input
                  id="reg-password"
                  autoComplete="new-password"
                  type="password"
                  required
                  minLength={MIN_PASSWORD_LENGTH}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className={inputClass}
                />
              </div>
              <div>
                <label htmlFor="reg-confirm" className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-400">Confirm password</label>
                <input
                  id="reg-confirm"
                  autoComplete="new-password"
                  type="password"
                  required
                  value={confirm}
                  onChange={(e) => setConfirm(e.target.value)}
                  className={inputClass}
                />
              </div>
              {error && <p className="text-xs text-rose-600 dark:text-rose-400">{error}</p>}
              <button
                type="submit"
                disabled={submitting}
                className="w-full rounded-lg bg-blue-600 py-2 text-sm font-medium text-white shadow-sm shadow-blue-600/20 transition-all hover:bg-blue-500 hover:shadow-md hover:shadow-blue-600/30 disabled:opacity-60 disabled:shadow-none"
              >
                {submitting ? 'Creating account...' : 'Create account'}
              </button>
            </form>
            <p className="mt-6 text-xs text-slate-400">
              Already have access?{' '}
              <Link to="/systems/crm/login" className="text-blue-600 hover:underline dark:text-blue-400">
                Sign in
              </Link>
            </p>
          </>
        )}
      </div>
    </div>
  )
}
