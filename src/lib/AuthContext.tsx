import type { User } from '@supabase/supabase-js'
import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react'
import { errorMessage } from './errors'
import { setRemember } from './sessionStore'
import { authNotes, isSupabaseConfigured, passwordIsCorrect, supabase } from './supabase'
import { markActive } from './useIdleSignOut'

export interface TeamMember {
  id: string
  fullName: string
  role: 'admin' | 'employee'
  status: 'pending' | 'approved'
}

interface AuthContextValue {
  user: User | null
  loading: boolean
  configured: boolean
  /** This account's row in team_members; null until it has loaded (see 0003_employee_access.sql). */
  member: TeamMember | null
  /** Set when the access check itself failed, as opposed to access being pending. */
  accessError: string | null
  recheckAccess: () => Promise<void>
  /** remember: "Keep me signed in" on this device (see sessionStore.ts). */
  signIn: (email: string, password: string, remember: boolean) => Promise<void>
  /** needsEmailConfirmation is true if a confirmation email was sent and no session exists yet. */
  signUp: (fullName: string, email: string, password: string) => Promise<{ needsEmailConfirmation: boolean }>
  signOut: () => Promise<void>
  /** Emails a reset link. Succeeds whether or not the account exists. */
  requestPasswordReset: (email: string) => Promise<void>
  mfa: MfaState
  /** Whether this account has two-step verification turned on. */
  mfaEnrolled: boolean
  /** Turns two-step verification off for this account. */
  disableMfa: () => Promise<void>
  /** Creates a new authenticator for this account, to scan and then confirm with verifyMfa. */
  startMfaSetup: () => Promise<MfaSetup>
  /** Confirms a 6-digit code. factorId is the one from startMfaSetup, or omitted to use the account's authenticator. */
  verifyMfa: (code: string, factorId?: string) => Promise<void>
  /** currentPassword is null only after a reset link signed this tab in. Signs out every other device. */
  changePassword: (newPassword: string, currentPassword: string | null) => Promise<void>
}

/**
 * Optional two-step verification (0008_two_step.sql). Once an account turns it
 * on, the database only opens CRM data to its sessions that passed the code.
 * verify: the account has it on and this session hasn't entered the code yet.
 */
export type MfaState = 'checking' | 'verify' | 'ok'

export interface MfaSetup {
  factorId: string
  /** SVG data URL of the QR code to scan. */
  qrCode: string
  /** The same key, for typing into the app by hand. */
  secret: string
}

const AuthContext = createContext<AuthContextValue | null>(null)

const codeError = (message: string) =>
  new Error(/invalid|expired|totp/i.test(message) ? 'That code is wrong or has expired. Enter the newest code from your app.' : message)

async function fetchMember(user: User): Promise<TeamMember> {
  const client = supabase!
  const read = () =>
    client.from('team_members').select('id, full_name, role, status').eq('id', user.id).maybeSingle()
  let { data, error } = await read()
  if (!error && !data) {
    // Normally the database adds this row at registration. It's missing only if
    // an admin removed the account, in which case it goes back to pending.
    await client.from('team_members').insert({ id: user.id, email: user.email ?? '' })
    ;({ data, error } = await read())
  }
  if (error) throw error
  if (!data) throw new Error("Your account isn't set up for the CRM yet. Ask your admin.")
  return { id: data.id, fullName: data.full_name, role: data.role, status: data.status }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null)
  // Without a Supabase project configured there is no auth at all (see .env.example).
  const [loading, setLoading] = useState(isSupabaseConfigured)
  const [member, setMember] = useState<TeamMember | null>(null)
  const [accessError, setAccessError] = useState<string | null>(null)
  const [mfa, setMfa] = useState<MfaState>('checking')
  const [mfaEnrolled, setMfaEnrolled] = useState(false)

  const refreshMfa = useCallback(async () => {
    if (!supabase) return
    const { data, error } = await supabase.auth.mfa.getAuthenticatorAssuranceLevel()
    // If this can't be read, let them in: the database still enforces the code.
    if (error || !data) return setMfa('ok')
    // Not nextLevel: it stays aal2 for a verified session after the authenticator is removed.
    const { data: current } = await supabase.auth.getSession()
    const enrolled = Boolean(current.session?.user.factors?.some((f) => f.status === 'verified'))
    setMfaEnrolled(enrolled)
    setMfa(enrolled && data.currentLevel !== 'aal2' ? 'verify' : 'ok')
  }, [])

  useEffect(() => {
    if (!supabase) return
    const { data } = supabase.auth.onAuthStateChange((event, session) => {
      // Outside the callback: calling the client from inside it can deadlock.
      if (session && event !== 'INITIAL_SESSION') setTimeout(() => void refreshMfa(), 0)
      const next = session?.user ?? null
      // Supabase re-emits the session on every tab focus; keep the same object
      // so that doesn't look like a new sign-in.
      setUser((current) => {
        // The first "no session" answer can arrive after a sign-in finished
        // (sessionStore.ts waits briefly for other tabs). A real sign-out
        // always comes as SIGNED_OUT, so a late empty INITIAL_SESSION is stale.
        if (event === 'INITIAL_SESSION' && !next && current) return current
        return current?.id === next?.id ? current : next
      })
      setLoading(false)
    })
    return () => data.subscription.unsubscribe()
  }, [refreshMfa])

  useEffect(() => {
    if (user) void refreshMfa()
    else setMfa('checking')
  }, [user, refreshMfa])

  const recheckAccess = useCallback(async () => {
    if (!user) return
    try {
      setMember(await fetchMember(user))
      setAccessError(null)
    } catch (error) {
      setAccessError(errorMessage(error))
    }
  }, [user])

  // Also on focus, so an approval or a removal applies without signing in again.
  useEffect(() => {
    if (!user) return
    const check = () => void recheckAccess()
    check()
    window.addEventListener('focus', check)
    return () => window.removeEventListener('focus', check)
  }, [user, recheckAccess])

  const signOut = useCallback(async () => {
    // 'local' still signs this browser out when the server can't be reached.
    await supabase?.auth.signOut({ scope: 'local' })
    sessionStorage.removeItem(authNotes.recovery)
    setMember(null)
    setAccessError(null)
  }, [])

  const value: AuthContextValue = {
    user,
    loading,
    configured: isSupabaseConfigured,
    // Never apply one account's access to another after switching users.
    member: member?.id === user?.id ? member : null,
    accessError,
    recheckAccess,
    signIn: async (email, password, remember) => {
      if (!supabase) return
      setRemember(remember)
      const { error } = await supabase.auth.signInWithPassword({ email, password })
      if (error) throw error
      markActive()
    },
    signUp: async (fullName, email, password) => {
      if (!supabase) return { needsEmailConfirmation: false }
      const { data, error } = await supabase.auth.signUp({ email, password, options: { data: { full_name: fullName } } })
      if (error) throw error
      return { needsEmailConfirmation: !data.session }
    },
    signOut,
    mfa,
    mfaEnrolled,
    disableMfa: async () => {
      if (!supabase) return
      const { data, error } = await supabase.auth.mfa.listFactors()
      if (error) throw error
      for (const factor of data.all) {
        if (factor.factor_type !== 'totp') continue
        const { error: removeError } = await supabase.auth.mfa.unenroll({ factorId: factor.id })
        if (removeError) throw removeError
      }
      // Picks up the account's new list of authenticators.
      await supabase.auth.refreshSession()
      await refreshMfa()
    },
    startMfaSetup: async () => {
      if (!supabase) throw new Error('Sign-in is not set up.')
      const { data: list, error: listError } = await supabase.auth.mfa.listFactors()
      if (listError) throw listError
      // A setup that was started and never confirmed would block a new one.
      for (const factor of list.all) {
        if (factor.factor_type === 'totp' && factor.status !== 'verified') {
          await supabase.auth.mfa.unenroll({ factorId: factor.id })
        }
      }
      const { data, error } = await supabase.auth.mfa.enroll({
        factorType: 'totp',
        friendlyName: `Authenticator ${new Date().toISOString().slice(0, 16)}`,
        issuer: 'Vertex Systems CRM',
      })
      if (error) throw error
      return { factorId: data.id, qrCode: data.totp.qr_code, secret: data.totp.secret }
    },
    verifyMfa: async (code, factorId) => {
      if (!supabase) return
      let id = factorId
      if (!id) {
        const { data, error } = await supabase.auth.mfa.listFactors()
        if (error) throw error
        id = data.totp[0]?.id
        if (!id) throw new Error('No authenticator is set up for this account. Sign out and in again to set one up.')
      }
      const { error } = await supabase.auth.mfa.challengeAndVerify({ factorId: id, code })
      if (error) throw codeError(error.message)
      markActive()
      await refreshMfa()
    },
    requestPasswordReset: async (email) => {
      if (!supabase) return
      // The site's address without its "#/..." page: the link comes back with
      // "?code=..." and supabase.ts sends it on to the reset page.
      const { error } = await supabase.auth.resetPasswordForEmail(email, {
        redirectTo: `${window.location.origin}${window.location.pathname}`,
      })
      if (error) throw error
    },
    changePassword: async (newPassword, currentPassword) => {
      if (!supabase || !user?.email) return
      if (currentPassword !== null && !(await passwordIsCorrect(user.email, currentPassword))) {
        throw new Error('Your current password is wrong.')
      }
      const { error } = await supabase.auth.updateUser({ password: newPassword })
      if (error) throw error
      // Anyone who had the old password is signed out wherever they used it.
      await supabase.auth.signOut({ scope: 'others' })
    },
  }

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used within AuthProvider')
  return ctx
}
