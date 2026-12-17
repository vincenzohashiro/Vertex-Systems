import { useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import AuthCard, { authButtonClass, authInputClass, authLabelClass, authLinkClass } from '../components/AuthCard'
import { useAuth } from '../lib/AuthContext'
import { errorMessage } from '../lib/errors'
import { MIN_PASSWORD_LENGTH, passwordProblem } from '../lib/password'
import { authNotes, FORGOT_PASSWORD_PATH } from '../lib/supabase'

/**
 * Two ways in: from a reset email (the link has already signed this tab in,
 * so no current password is asked for), or from the key button in the CRM,
 * which asks for the current password so an unlocked screen isn't enough.
 */
export default function ChangePassword() {
  const { user, loading, member, changePassword } = useAuth()
  const navigate = useNavigate()
  const fromResetLink = Boolean(user) && sessionStorage.getItem(authNotes.recovery) === user?.id
  const [current, setCurrent] = useState('')
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)

  if (loading) return null
  if (!user) {
    return (
      <AuthCard title="Link expired" intro="This reset link has expired, was already used, or was opened in a different browser from the one that asked for it.">
        <Link to={FORGOT_PASSWORD_PATH} className={authButtonClass}>
          Send a new link
        </Link>
      </AuthCard>
    )
  }

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    setError('')
    const problem = passwordProblem(password, user.email, member?.fullName)
    if (problem) return setError(problem)
    if (password !== confirm) return setError('The two new passwords do not match.')
    if (!fromResetLink && password === current) return setError('Choose a password you are not using now.')
    setSaving(true)
    try {
      await changePassword(password, fromResetLink ? null : current)
      sessionStorage.removeItem(authNotes.recovery)
      navigate('/systems/crm', { replace: true })
    } catch (err) {
      setError(errorMessage(err))
      setSaving(false)
    }
  }

  return (
    <AuthCard
      title={fromResetLink ? 'Choose a new password' : 'Change your password'}
      intro={`For ${user.email}. Any other device signed in to this account will be signed out.`}
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {/* Lets password managers save the new password against the right account. */}
        <input type="email" autoComplete="username" value={user.email ?? ''} readOnly hidden />
        {!fromResetLink && (
          <div>
            <label htmlFor="pw-current" className={authLabelClass}>
              Current password
            </label>
            <input
              id="pw-current"
              type="password"
              required
              autoComplete="current-password"
              value={current}
              onChange={(e) => setCurrent(e.target.value)}
              className={authInputClass}
            />
          </div>
        )}
        <div>
          <label htmlFor="pw-new" className={authLabelClass}>
            New password
          </label>
          <input
            id="pw-new"
            type="password"
            required
            minLength={MIN_PASSWORD_LENGTH}
            autoComplete="new-password"
            aria-describedby="pw-hint"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className={authInputClass}
          />
          <p id="pw-hint" className="mt-1 text-xs text-slate-400">
            At least {MIN_PASSWORD_LENGTH} characters. A few unrelated words works well.
          </p>
        </div>
        <div>
          <label htmlFor="pw-confirm" className={authLabelClass}>
            New password again
          </label>
          <input
            id="pw-confirm"
            type="password"
            required
            autoComplete="new-password"
            value={confirm}
            onChange={(e) => setConfirm(e.target.value)}
            className={authInputClass}
          />
        </div>
        {error && (
          <p role="alert" className="text-xs text-rose-600 dark:text-rose-400">
            {error}
          </p>
        )}
        <button type="submit" disabled={saving} className={authButtonClass}>
          {saving ? 'Saving...' : 'Save new password'}
        </button>
      </form>
      {!fromResetLink && (
        <p className="mt-6 text-xs text-slate-400">
          <Link to="/systems/crm" className={authLinkClass}>
            Back to the CRM
          </Link>
        </p>
      )}
    </AuthCard>
  )
}
