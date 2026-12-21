import { Check, Copy, ShieldCheck } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { useAuth, type MfaSetup } from '../lib/AuthContext'
import { errorMessage } from '../lib/errors'
import AuthCard, { authButtonClass, authInputClass, authLabelClass } from './AuthCard'
import { Card } from './ui'

// Optional two-step verification (0008_two_step.sql). Anyone can turn it on for
// their own account from the Team page; once on, signing in also takes a code.

/** A 6-digit authenticator code. Submits by itself once all six are in. */
function CodeField({ busy, onComplete, autoFocus = true }: { busy: boolean; onComplete: (code: string) => void; autoFocus?: boolean }) {
  const [code, setCode] = useState('')
  return (
    <div>
      <label htmlFor="two-step-code" className={authLabelClass}>
        6-digit code
      </label>
      <input
        id="two-step-code"
        name="code"
        inputMode="numeric"
        autoComplete="one-time-code"
        pattern="[0-9]{6}"
        maxLength={6}
        required
        autoFocus={autoFocus}
        disabled={busy}
        value={code}
        onChange={(e) => {
          const digits = e.target.value.replace(/\D/g, '').slice(0, 6)
          setCode(digits)
          if (digits.length === 6) onComplete(digits)
        }}
        className={`${authInputClass} text-center font-mono text-xl tracking-[0.5em]`}
      />
    </div>
  )
}

function useCodeSubmit(verify: (code: string) => Promise<void>) {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [attempt, setAttempt] = useState(0)
  const submit = async (code: string) => {
    if (busy) return
    setBusy(true)
    setError('')
    try {
      await verify(code)
    } catch (e) {
      setError(errorMessage(e))
      setAttempt((n) => n + 1) // clears the field for the next try
    } finally {
      setBusy(false)
    }
  }
  const onSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    const code = new FormData(e.currentTarget).get('code')
    if (typeof code === 'string') void submit(code)
  }
  return { busy, error, attempt, submit, onSubmit }
}

const errorClass = 'text-xs text-rose-600 dark:text-rose-400'

/** Shown instead of the CRM when the account has two-step on and this session hasn't entered the code. */
export default function TwoStepGate() {
  const { mfa, verifyMfa, signOut } = useAuth()
  const { busy, error, attempt, submit, onSubmit } = useCodeSubmit((code) => verifyMfa(code))

  if (mfa !== 'verify') {
    return (
      <div className="flex min-h-dvh items-center justify-center bg-slate-50 text-sm text-slate-500 dark:bg-slate-950 dark:text-slate-400">
        Checking sign-in...
      </div>
    )
  }
  return (
    <AuthCard title="Enter your code" intro="Your account has two-step verification on. Open your authenticator app and enter the 6-digit code for Vertex Systems CRM.">
      <form onSubmit={onSubmit} className="space-y-4">
        <CodeField key={attempt} busy={busy} onComplete={(code) => void submit(code)} />
        {error && <p role="alert" className={errorClass}>{error}</p>}
        <button type="submit" disabled={busy} className={authButtonClass}>
          {busy ? 'Checking...' : 'Continue'}
        </button>
      </form>
      <p className="mt-5 text-xs leading-relaxed text-slate-400">
        Lost your phone or changed apps? Ask an admin to reset your two-step verification on the Team page.
      </p>
      <button type="button" onClick={() => void signOut()} className="mt-5 text-xs text-slate-500 hover:underline dark:text-slate-400">
        Sign out
      </button>
    </AuthCard>
  )
}

const quietButton =
  'rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-100 disabled:opacity-60 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800'

/** Team page, under "Your account": turn two-step verification on or off for yourself. */
export function TwoStepSettings({ onChanged }: { onChanged?: () => void }) {
  const { mfaEnrolled, startMfaSetup, verifyMfa, disableMfa } = useAuth()
  const [setup, setSetup] = useState<MfaSetup | null>(null)
  const [working, setWorking] = useState(false)
  const [error, setError] = useState('')
  const [copied, setCopied] = useState(false)
  const code = useCodeSubmit(async (value) => {
    await verifyMfa(value, setup?.factorId)
    setSetup(null)
    onChanged?.()
  })

  const act = async (action: () => Promise<void>) => {
    setWorking(true)
    setError('')
    try {
      await action()
    } catch (e) {
      setError(errorMessage(e))
    } finally {
      setWorking(false)
    }
  }

  return (
    <Card>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex min-w-0 gap-3">
          <div
            className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ${
              mfaEnrolled
                ? 'bg-emerald-50 text-emerald-600 dark:bg-emerald-500/10 dark:text-emerald-300'
                : 'bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400'
            }`}
          >
            <ShieldCheck size={18} />
          </div>
          <div className="min-w-0">
            <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              Two-step verification <span className="font-normal text-slate-400">· {mfaEnrolled ? 'On' : 'Off'}</span>
            </h2>
            <p className="mt-1 max-w-prose text-xs leading-relaxed text-slate-500 dark:text-slate-400">
              {mfaEnrolled
                ? 'Signing in to your account takes your password and a code from your authenticator app. Someone who learns your password still cannot get in.'
                : 'Optional, and recommended. Signing in will also take a 6-digit code from an app on your phone, so a stolen password alone is not enough.'}
            </p>
          </div>
        </div>
        {!setup &&
          (mfaEnrolled ? (
            <button
              type="button"
              disabled={working}
              onClick={() => {
                if (window.confirm('Turn off two-step verification? Your password alone will open your account again.')) void act(disableMfa)
              }}
              className={quietButton}
            >
              {working ? 'Turning off...' : 'Turn off'}
            </button>
          ) : (
            <button
              type="button"
              disabled={working}
              onClick={() => void act(async () => setSetup(await startMfaSetup()))}
              className="rounded-lg bg-blue-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-blue-500 disabled:opacity-60"
            >
              {working ? 'Preparing...' : 'Turn on'}
            </button>
          ))}
      </div>
      {error && <p role="alert" className={`mt-3 ${errorClass}`}>{error}</p>}

      {setup && (
        <div className="mt-5 grid gap-5 border-t border-slate-100 pt-5 sm:grid-cols-[auto_1fr] dark:border-slate-800">
          <img
            src={setup.qrCode}
            alt="QR code for your authenticator app"
            className="mx-auto h-40 w-40 rounded-lg border border-slate-200 bg-white p-2 sm:mx-0"
          />
          <div className="min-w-0 space-y-4">
            <ol className="list-inside list-decimal space-y-1 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
              <li>Open an authenticator app: Google Authenticator, Microsoft Authenticator, 1Password or Authy.</li>
              <li>Add an account and scan this code.</li>
              <li>Enter the 6-digit code it shows.</li>
            </ol>
            <details className="rounded-lg bg-slate-50 px-3 py-2 text-xs text-slate-600 dark:bg-slate-800/60 dark:text-slate-300">
              <summary className="cursor-pointer font-medium">Can't scan? Type the key instead</summary>
              <div className="mt-2 flex items-center gap-2">
                <code className="min-w-0 flex-1 break-all font-mono text-[13px] text-slate-800 dark:text-slate-100">
                  {setup.secret.replace(/(.{4})/g, '$1 ').trim()}
                </code>
                <button
                  type="button"
                  onClick={async () => {
                    try {
                      await navigator.clipboard.writeText(setup.secret)
                      setCopied(true)
                      setTimeout(() => setCopied(false), 1500)
                    } catch {
                      // Clipboard blocked: the key is still selectable.
                    }
                  }}
                  className="inline-flex shrink-0 items-center gap-1 rounded-md px-2 py-1 font-medium hover:bg-slate-200 dark:hover:bg-slate-700"
                >
                  {copied ? <Check size={12} /> : <Copy size={12} />}
                  {copied ? 'Copied' : 'Copy'}
                </button>
              </div>
            </details>
            <form onSubmit={code.onSubmit} className="space-y-3 sm:max-w-xs">
              <CodeField key={code.attempt} busy={code.busy} onComplete={(value) => void code.submit(value)} />
              {code.error && <p role="alert" className={errorClass}>{code.error}</p>}
              <div className="flex gap-2">
                <button type="submit" disabled={code.busy} className={`${authButtonClass} flex-1`}>
                  {code.busy ? 'Checking...' : 'Turn on'}
                </button>
                <button type="button" onClick={() => setSetup(null)} className={quietButton}>
                  Cancel
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </Card>
  )
}
