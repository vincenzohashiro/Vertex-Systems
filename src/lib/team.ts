import { useEffect, useState } from 'react'
import { useAuth } from './AuthContext'
import { useCrmMode } from './crmMode'
import { supabase } from './supabase'

const SAMPLE_TEAM = ['Jordan Lee', 'Priya Nair', 'Marcus Alvarado']

/** Who is using the CRM and what they may do. The database enforces the same rules. */
export function useMe() {
  const { demo } = useCrmMode()
  const { user, member } = useAuth()
  if (demo || !supabase) return { name: SAMPLE_TEAM[0], isAdmin: true }
  return { name: member?.fullName || user?.email || '', isAdmin: member?.role === 'admin' }
}

/** Names of approved teammates, for owner / assignee pickers. */
export function useTeamNames() {
  const { demo } = useCrmMode()
  const [names, setNames] = useState<string[]>([])
  const client = demo ? null : supabase

  useEffect(() => {
    if (!client) return
    let cancelled = false
    void client
      .from('team_members')
      .select('full_name, email')
      .eq('status', 'approved')
      .order('full_name')
      .then(({ data }) => {
        if (!cancelled && data) setNames(data.map((m) => m.full_name || m.email))
      })
    return () => {
      cancelled = true
    }
  }, [client])

  return client ? names : SAMPLE_TEAM
}
