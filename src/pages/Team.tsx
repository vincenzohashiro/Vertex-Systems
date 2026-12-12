import { Check, Trash2, UserX } from 'lucide-react'
import { useEffect, useState } from 'react'
import { useAuth } from '../lib/AuthContext'
import { isSupabaseConfigured, supabase } from '../lib/supabase'
import { Badge, Card } from '../components/ui'

interface TeamMemberRow {
  id: string
  email: string
  status: 'pending' | 'approved'
  created_at: string
  approved_at: string | null
}

// Approve (or remove) accounts created through /systems/crm/register. Only
// meaningful for approved members — RLS (0002_team_approval.sql) already
// stops anyone else from reading this table at all, this page is just the UI
// for what the database already enforces.
export default function Team() {
  const { user } = useAuth()
  const [members, setMembers] = useState<TeamMemberRow[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [busyId, setBusyId] = useState<string | null>(null)

  useEffect(() => {
    if (!supabase) return
    const client = supabase

    const load = async () => {
      const { data, error: loadError } = await client
        .from('team_members')
        .select('id, email, status, created_at, approved_at')
        .order('created_at', { ascending: false })
      if (loadError) setError(loadError.message)
      else setMembers(data ?? [])
      setLoading(false)
    }

    void load()
    const channel = client
      .channel(`team-members-${Math.random().toString(36).slice(2)}`)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'team_members' }, () => void load())
      .subscribe()
    return () => void client.removeChannel(channel)
  }, [])

  const approve = async (id: string) => {
    if (!supabase) return
    setBusyId(id)
    setError(null)
    const { error: updateError } = await supabase
      .from('team_members')
      .update({ status: 'approved', approved_at: new Date().toISOString() })
      .eq('id', id)
    if (updateError) setError(updateError.message)
    setBusyId(null)
  }

  const revoke = async (id: string) => {
    if (!supabase) return
    setBusyId(id)
    setError(null)
    const { error: updateError } = await supabase
      .from('team_members')
      .update({ status: 'pending', approved_at: null })
      .eq('id', id)
    if (updateError) setError(updateError.message)
    setBusyId(null)
  }

  const remove = async (id: string) => {
    if (!supabase) return
    if (!window.confirm('Remove this account from the team? They will lose CRM access immediately.')) return
    setBusyId(id)
    setError(null)
    const { error: deleteError } = await supabase.from('team_members').delete().eq('id', id)
    if (deleteError) setError(deleteError.message)
    setBusyId(null)
  }

  if (!isSupabaseConfigured) {
    return (
      <Card>
        <p className="text-sm text-slate-500 dark:text-slate-400">
          Team management needs a connected Supabase project — there's no account system in demo mode.
        </p>
      </Card>
    )
  }

  const pending = members.filter((m) => m.status === 'pending')
  const approved = members.filter((m) => m.status === 'approved')

  return (
    <div className="space-y-6">
      {error && (
        <p role="alert" className="rounded-lg bg-rose-50 px-3 py-2 text-sm text-rose-700 dark:bg-rose-500/10 dark:text-rose-300">
          {error}
        </p>
      )}

      <Card>
        <h2 className="mb-3 text-sm font-semibold text-slate-900 dark:text-slate-100">
          Pending approval {pending.length > 0 && `(${pending.length})`}
        </h2>
        {loading ? (
          <p className="text-sm text-slate-400">Loading...</p>
        ) : pending.length === 0 ? (
          <p className="text-sm text-slate-400">No one's waiting on approval.</p>
        ) : (
          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {pending.map((m) => (
              <div key={m.id} className="flex items-center justify-between py-3 first:pt-0">
                <div>
                  <p className="text-sm font-medium text-slate-800 dark:text-slate-200">{m.email}</p>
                  <p className="text-xs text-slate-400">Registered {new Date(m.created_at).toLocaleDateString()}</p>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => approve(m.id)}
                    disabled={busyId === m.id}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-emerald-500 disabled:opacity-60"
                  >
                    <Check size={13} /> Approve
                  </button>
                  <button
                    onClick={() => remove(m.id)}
                    disabled={busyId === m.id}
                    className="inline-flex items-center gap-1.5 rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-rose-600 dark:hover:bg-slate-800"
                    title="Remove"
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </Card>

      <Card>
        <h2 className="mb-3 text-sm font-semibold text-slate-900 dark:text-slate-100">Team ({approved.length})</h2>
        <div className="divide-y divide-slate-100 dark:divide-slate-800">
          {approved.map((m) => {
            const isSelf = m.id === user?.id
            return (
              <div key={m.id} className="flex items-center justify-between py-3 first:pt-0">
                <div>
                  <p className="text-sm font-medium text-slate-800 dark:text-slate-200">
                    {m.email} {isSelf && <span className="text-xs text-slate-400">(you)</span>}
                  </p>
                  <p className="text-xs text-slate-400">
                    Approved {m.approved_at ? new Date(m.approved_at).toLocaleDateString() : '-'}
                  </p>
                </div>
                {!isSelf && (
                  <div className="flex items-center gap-2">
                    <Badge>Approved</Badge>
                    <button
                      onClick={() => revoke(m.id)}
                      disabled={busyId === m.id}
                      className="inline-flex items-center gap-1.5 rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-amber-600 dark:hover:bg-slate-800"
                      title="Revoke access"
                    >
                      <UserX size={14} />
                    </button>
                  </div>
                )}
              </div>
            )
          })}
        </div>
      </Card>
    </div>
  )
}
