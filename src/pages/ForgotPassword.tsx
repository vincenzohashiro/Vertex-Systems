import { useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import AuthCard, { authButtonClass, authInputClass, authLabelClass, authLinkClass, AuthNotice, takeNotice } from '../components/AuthCard'
import { useAuth } from '../lib/AuthContext'
import { errorMessage } from '../lib/errors'
import { authNotes } from '../lib/supabase'

export default function ForgotPassword() {
  const { requestPasswordReset } = useAuth()
  const [notice] = useState(() => takeNotice(authNotes.notice))
  const [email, setEmail] = useState('')
  const [error, setError] = useState('')
  const [sending, setSending] = useState(false)
  const [sentTo, setSentTo] = useState('')

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    setError('')
    setSending(true)
    try {
      await requestPasswordReset(email.trim())
      setSentTo(email.trim())
    } catch (err) {
      setError(errorMessage(err))
    } finally {
      setSending(false)
    }
  }

  if (sentTo) {
    return (
      <AuthCard title="Check your email">
        {/* Same answer whether or not the account exists, so this page can't be used to find employees' emails. */}
        <p className="text-sm leading-relaxed text-slate-500 dark:text-slate-400">
          If {sentTo} has a CRM account, a reset link is on its way. It works once, for one hour, and only in this
          browser. Check your spam folder if it doesn't arrive in a few minutes.
        </p>
        <Link to="/systems/crm/login" className={`${authButtonClass} mt-6`}>
          Back to sign in
        </Link>
      </AuthCard>
    )
  }

  return (
    <AuthCard title="Reset your password" intro="Enter the email you sign in with and we'll send you a link to choose a new password.">
      {notice && <AuthNotice>{notice}</AuthNotice>}
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label htmlFor="forgot-email" className={authLabelClass}>
            Email
          </label>
          <input
            id="forgot-email"
            type="email"
            required
            autoComplete="username"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className={authInputClass}
          />
        </div>
        {error && (
          <p role="alert" className="text-xs text-rose-600 dark:text-rose-400">
            {error}
          </p>
        )}
        <button type="submit" disabled={sending} className={authButtonClass}>
          {sending ? 'Sending...' : 'Send reset link'}
        </button>
      </form>
      <p className="mt-6 text-xs text-slate-400">
        Remembered it?{' '}
        <Link to="/systems/crm/login" className={authLinkClass}>
          Sign in
        </Link>
      </p>
    </AuthCard>
  )
}
