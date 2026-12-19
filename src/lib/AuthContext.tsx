import type { User } from '@supabase/supabase-js'
import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react'
import { errorMessage } from './errors'
import { setRemember } from './sessionStore'
import { authNotes, isSupabaseConfigured, supabase } from './supabase'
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
  /** currentPassword is null only after a reset link signed this tab in. Signs out every other device. */
  changePassword: (newPassword: string, currentPassword: string | null) => Promise<void>
}

const AuthContext = createContext<AuthContextValue | null>(null)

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

  useEffect(() => {
    if (!supabase) return
    const { data } = supabase.auth.onAuthStateChange((_event, session) => {
      const next = session?.user ?? null
      // Supabase re-emits the session on every tab focus; keep the same object
      // so that doesn't look like a new sign-in.
      setUser((current) => (current?.id === next?.id ? current : next))
      setLoading(false)
    })
    return () => data.subscription.unsubscribe()
  }, [])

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
      if (currentPassword !== null) {
        const check = await supabase.auth.signInWithPassword({ email: user.email, password: currentPassword })
        if (check.error) {
          throw new Error(/invalid login credentials/i.test(check.error.message) ? 'Your current password is wrong.' : check.error.message)
        }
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
