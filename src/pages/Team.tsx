import { useCallback, useEffect, useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { Badge, Card, EmptyNote, ErrorNote } from '../components/ui'
import { useAuth } from '../lib/AuthContext'
import { TwoStepSettings } from '../components/TwoStepGate'
import { VertexCloudCard } from '../components/VertexCloudCard'
import { errorMessage } from '../lib/errors'
import { formatDate } from '../lib/format'
import { supabase } from '../lib/supabase'
import { useMe } from '../lib/team'

interface TeamMemberRow {
  id: string
  full_name: string
  email: string
  role: 'admin' | 'employee'
  status: 'pending' | 'approved'
  created_at: string
}

const inputClass =
  'w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 focus:border-blue-400 focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200'
const quietButton =
  'rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-100 disabled:opacity-60 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800'

/** Each person keeps their own display name up to date. Passwords change on their own page, which asks for the current one. */
function MyAccount({ onSaved }: { onSaved: () => Promise<void> }) {
  const { member, recheckAccess } = useAuth()
  const [name, setName] = useState(member?.fullName ?? '')
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  const save = async (e: FormEvent) => {
    e.preventDefault()
    if (!supabase) return
    setBusy(true)
    setError('')
    setMessage('')
    try {
      if (name.trim() !== member?.fullName) {
        const { error: nameError } = await supabase.rpc('set_my_crm_name', { new_name: name })
        if (nameError) throw nameError
        await Promise.all([recheckAccess(), onSaved()])
      }
      setMessage('Saved.')
    } catch (err) {
      setError(errorMessage(err))
    } finally {
      setBusy(false)
    }
  }

  return (
    <Card>
      <h2 className="mb-4 text-sm font-semibold text-slate-900 dark:text-slate-100">Your account</h2>
      <form onSubmit={save} className="grid grid-cols-1 items-end gap-4 sm:grid-cols-[1fr_1fr_auto]">
        <label className="text-xs font-medium text-slate-600 dark:text-slate-400">
          Name
          <input required maxLength={80} value={name} onChange={(e) => setName(e.target.value)} className={`mt-1 ${inputClass}`} />
        </label>
        <p className="pb-2 text-sm text-slate-500 dark:text-slate-400">
          <Link to="/systems/crm/password" className="text-blue-600 hover:underline dark:text-blue-400">
            Change your password
          </Link>
        </p>
        <button
          disabled={busy}
          className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-500 disabled:opacity-60"
        >
          {busy ? 'Saving...' : 'Save'}
        </button>
      </form>
      <div aria-live="polite" className="mt-3 text-sm">
        {error ? <p className="text-rose-600 dark:text-rose-400">{error}</p> : <p className="text-slate-500">{message}</p>}
      </div>
    </Card>
  )
}

// Admins approve, promote and remove accounts here; everyone else sees who is
// on the team. The database enforces this too (0003_employee_access.sql).
export default function Team() {
  const { user } = useAuth()
  const { isAdmin } = useMe()
  const [members, setMembers] = useState<TeamMemberRow[]>([])
  const [loading, setLoading] = useState(Boolean(supabase))
  const [loadError, setLoadError] = useState<string | null>(null)
  const [actionError, setActionError] = useState('')
  const [busyId, setBusyId] = useState<string | null>(null)
  // Who has two-step verification on (0008_two_step.sql). Admins only; empty until it loads.
  const [mfaOn, setMfaOn] = useState<Record<string, boolean>>({})

  const load = useCallback(async () => {
    if (!supabase) return
    const { data, error } = await supabase
      .from('team_members')
      .select('id, full_name, email, role, status, created_at')
      .order('created_at')
    if (error) setLoadError(errorMessage(error))
    else {
      setMembers(data)
      setLoadError(null)
    }
    setLoading(false)
    if (isAdmin) {
      const status = await supabase.rpc('team_mfa_status')
      // Before 0008 is run the function doesn't exist; the page works without it.
      if (!status.error) {
        setMfaOn(Object.fromEntries((status.data as { member_id: string; enrolled: boolean }[]).map((r) => [r.member_id, r.enrolled])))
      }
    }
  }, [isAdmin])

  useEffect(() => {
    if (!supabase) return
    const client = supabase
    const refresh = () => void load()
    refresh()
    const channel = client
      .channel(`team-members-${Math.random().toString(36).slice(2)}`)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'team_members' }, refresh)
      .subscribe()
    window.addEventListener('focus', refresh)
    return () => {
      window.removeEventListener('focus', refresh)
      void client.removeChannel(channel)
    }
  }, [load])

  if (!supabase) {
    return (
      <Card>
        <p className="text-sm text-slate-500 dark:text-slate-400">
          Team management needs a connected Supabase project. See README.md, "Connect Supabase".
        </p>
      </Card>
    )
  }
  const client = supabase

  const run = async (
    id: string,
    action: () => PromiseLike<{ data: unknown[] | null; error: { message: string } | null }>,
  ) => {
    setBusyId(id)
    setActionError('')
    const { data, error } = await action()
    if (error) setActionError(errorMessage(error))
    // Row Level Security ignores a forbidden change rather than rejecting it.
    else if (!data?.length) setActionError('Nothing changed. Only admins can manage accounts.')
    await load()
    setBusyId(null)
  }

  const patch = (id: string, values: Partial<TeamMemberRow> & { approved_at?: string | null }) =>
    run(id, () => client.from('team_members').update(values).eq('id', id).select('id'))

  const remove = (m: TeamMemberRow) => {
    if (!window.confirm(`Remove ${m.full_name || m.email} from the CRM?`)) return
    void run(m.id, () => client.from('team_members').delete().eq('id', m.id).select('id'))
  }

  const resetMfa = async (m: TeamMemberRow) => {
    const who = m.full_name || m.email
    if (!window.confirm(`Reset two-step verification for ${who}? They'll be signed out everywhere, can sign in with just their password, and can turn it on again with a new phone.`)) return
    setBusyId(m.id)
    setActionError('')
    const { error } = await client.rpc('reset_member_mfa', { member: m.id })
    if (error) setActionError(errorMessage(error))
    await load()
    setBusyId(null)
  }

  const pending = members.filter((m) => m.status === 'pending')
  const approved = members.filter((m) => m.status === 'approved')

  return (
    <div className="space-y-6">
      <ErrorNote>{loadError || actionError}</ErrorNote>

      {isAdmin && (
        <Card>
          <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">Waiting for approval ({pending.length})</h2>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Anyone can register, so only approve people who told you they signed up. Approving gives access to every lead
            and customer.
          </p>
          <ul className="mt-3 divide-y divide-slate-100 dark:divide-slate-800">
            {pending.map((m) => (
              <li key={m.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
                <div className="min-w-0">
                  <p className="text-sm font-medium text-slate-800 dark:text-slate-200">{m.full_name || 'No name given'}</p>
                  <p className="break-all text-xs text-slate-500 dark:text-slate-400">
                    {m.email} · Registered {formatDate(m.created_at)}
                  </p>
                </div>
                <div className="flex gap-2">
                  <button
                    onClick={() => void patch(m.id, { status: 'approved', approved_at: new Date().toISOString() })}
                    disabled={busyId === m.id}
                    className="rounded-lg bg-blue-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-blue-500 disabled:opacity-60"
                  >
                    Approve
                  </button>
                  <button onClick={() => remove(m)} disabled={busyId === m.id} className={quietButton}>
                    Remove
                  </button>
                </div>
              </li>
            ))}
          </ul>
          {pending.length === 0 && (
            <EmptyNote loading={loading} error={loadError}>
              No one is waiting.
            </EmptyNote>
          )}
        </Card>
      )}

      <Card>
        <h2 className="mb-3 text-sm font-semibold text-slate-900 dark:text-slate-100">Team ({approved.length})</h2>
        <ul className="divide-y divide-slate-100 dark:divide-slate-800">
          {approved.map((m) => (
            <li key={m.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
              <div className="min-w-0">
                <p className="text-sm font-medium text-slate-800 dark:text-slate-200">
                  {m.full_name || m.email} {m.id === user?.id && <span className="text-xs text-slate-400">(you)</span>}
                </p>
                <p className="break-all text-xs text-slate-500 dark:text-slate-400">{m.email}</p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <Badge>{m.role === 'admin' ? 'Admin' : 'Employee'}</Badge>
                {m.id in mfaOn && <Badge>{mfaOn[m.id] ? 'Two-step on' : 'Two-step off'}</Badge>}
                {isAdmin && m.id !== user?.id && (
                  <>
                    {mfaOn[m.id] && (
                      <button onClick={() => void resetMfa(m)} disabled={busyId === m.id} className={quietButton}>
                        Reset two-step
                      </button>
                    )}
                    <button
                      onClick={() => void patch(m.id, { role: m.role === 'admin' ? 'employee' : 'admin' })}
                      disabled={busyId === m.id}
                      className={quietButton}
                    >
                      {m.role === 'admin' ? 'Make employee' : 'Make admin'}
                    </button>
                    <button
                      onClick={() => void patch(m.id, { status: 'pending', approved_at: null })}
                      disabled={busyId === m.id}
                      className={quietButton}
                    >
                      Suspend access
                    </button>
                  </>
                )}
              </div>
            </li>
          ))}
        </ul>
        {approved.length === 0 && (
          <EmptyNote loading={loading} error={loadError}>
            No approved members.
          </EmptyNote>
        )}
      </Card>

      {isAdmin && <VertexCloudCard />}

      <MyAccount onSaved={load} />
      <TwoStepSettings onChanged={load} />
    </div>
  )
}
