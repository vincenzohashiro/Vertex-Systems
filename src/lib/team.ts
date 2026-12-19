import { useEffect, useMemo, useState } from 'react'
import { sampleMemberId } from '../data/leads'
import { useAuth } from './AuthContext'
import { useCrmMode } from './crmMode'
import { supabase } from './supabase'

export interface TeamMemberOption {
  id: string
  name: string
}

const SAMPLE_TEAM: TeamMemberOption[] = ['Jordan Lee', 'Priya Nair', 'Marcus Alvarado'].map((name) => ({
  id: sampleMemberId(name),
  name,
}))

/** Who is using the CRM and what they may do. The database enforces the same rules. */
export function useMe() {
  const { demo } = useCrmMode()
  const { user, member } = useAuth()
  if (demo || !supabase) return { ...SAMPLE_TEAM[0], isAdmin: true }
  return { id: user?.id ?? '', name: member?.fullName || user?.email || '', isAdmin: member?.role === 'admin' }
}

/** Approved teammates, for owner, assignee and "added by" pickers. */
export function useTeamMembers() {
  const { demo } = useCrmMode()
  const [members, setMembers] = useState<TeamMemberOption[]>([])
  const client = demo ? null : supabase

  useEffect(() => {
    if (!client) return
    let cancelled = false
    void client
      .from('team_members')
      .select('id, full_name, email')
      .eq('status', 'approved')
      .order('full_name')
      .then(({ data }) => {
        if (!cancelled && data) setMembers(data.map((m) => ({ id: m.id, name: m.full_name || m.email })))
      })
    return () => {
      cancelled = true
    }
  }, [client])

  return client ? members : SAMPLE_TEAM
}

/** Names of approved teammates. */
export function useTeamNames() {
  const members = useTeamMembers()
  return useMemo(() => members.map((m) => m.name), [members])
}

/** Team members without a name set show as their email; the part before the @ reads as one. */
export const shortName = (name: string) => (name.includes('@') ? name.slice(0, name.indexOf('@')) : name)
