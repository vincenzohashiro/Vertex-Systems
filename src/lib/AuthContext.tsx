import type { User } from '@supabase/supabase-js'
import { createContext, useContext, useEffect, useState, type ReactNode } from 'react'
import { isSupabaseConfigured, supabase } from './supabase'

export type TeamStatus = 'pending' | 'approved' | null

interface AuthContextValue {
  user: User | null
  loading: boolean
  configured: boolean
  /** null while unknown/loading, otherwise whether this account can see CRM data (see 0002_team_approval.sql). */
  teamStatus: TeamStatus
  signIn: (email: string, password: string) => Promise<void>
  /** Returns true if a confirmation email was sent and no session exists yet. */
  signUp: (email: string, password: string) => Promise<{ needsEmailConfirmation: boolean }>
  signOut: () => Promise<void>
}

const AuthContext = createContext<AuthContextValue | null>(null)

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null)
  // PLACEHOLDER MODE: without a real Supabase project configured, skip auth
  // entirely so the demo is reachable with zero setup (see .env.example).
  const [loading, setLoading] = useState(isSupabaseConfigured)
  const [teamStatus, setTeamStatus] = useState<TeamStatus>(null)

  useEffect(() => {
    if (!supabase) return
    let cancelled = false

    void supabase.auth.getSession().then(({ data }) => {
      if (cancelled) return
      setUser(data.session?.user ?? null)
      setLoading(false)
    })

    const { data } = supabase.auth.onAuthStateChange((_event, session) => {
      setUser(session?.user ?? null)
      setLoading(false)
    })

    return () => {
      cancelled = true
      data.subscription.unsubscribe()
    }
  }, [])

  // Whenever a session appears, make sure this account has a team_members
  // row (creating one if this is their first sign-in since registering —
  // see the auto-approve-the-first-ever-row trigger in 0002_team_approval.sql)
  // and track whether they're actually allowed to see CRM data yet.
  useEffect(() => {
    if (!supabase || !user) {
      setTeamStatus(null)
      return
    }
    let cancelled = false
    const client = supabase

    const ensureRow = async () => {
      const { data: existing } = await client.from('team_members').select('status').eq('id', user.id).maybeSingle()
      if (cancelled) return
      if (existing) {
        setTeamStatus(existing.status as TeamStatus)
        return
      }
      const { data: inserted, error } = await client
        .from('team_members')
        .insert({ id: user.id, email: user.email ?? '' })
        .select('status')
        .single()
      if (cancelled) return
      if (error) {
        // Most likely a race (two tabs signing in for the first time at once)
        // inserted the row already — re-read it instead of failing.
        const { data: retry } = await client.from('team_members').select('status').eq('id', user.id).maybeSingle()
        if (!cancelled) setTeamStatus((retry?.status as TeamStatus) ?? null)
        return
      }
      setTeamStatus(inserted.status as TeamStatus)
    }

    void ensureRow()
    return () => {
      cancelled = true
    }
  }, [user])

  const value: AuthContextValue = {
    user,
    loading,
    configured: isSupabaseConfigured,
    teamStatus,
    signIn: async (email, password) => {
      if (!supabase) return
      const { error } = await supabase.auth.signInWithPassword({ email, password })
      if (error) throw error
    },
    signUp: async (email, password) => {
      if (!supabase) return { needsEmailConfirmation: false }
      const { data, error } = await supabase.auth.signUp({ email, password })
      if (error) throw error
      return { needsEmailConfirmation: !data.session }
    },
    signOut: async () => {
      await supabase?.auth.signOut()
    },
  }

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used within AuthProvider')
  return ctx
}
