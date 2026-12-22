import { useCallback, useEffect, useState } from 'react'
import { errorMessage } from '../lib/errors'
import { formatDateTime } from '../lib/format'
import { gardenConnection, supabase } from '../lib/supabase'
import { Badge, Card, EmptyNote, ErrorNote } from './ui'

interface Person {
  id: string
  name: string
  pc: string
  activated_at: string | null
  last_seen: string | null
  used_today: number
  daily_limit: number
  refused_at: string | null
  refused_pc: string
}
interface Overview {
  connected: boolean
  reported_at: string | null
  sharing: boolean
  people: Person[]
}

// Garden reports at least every 5 minutes while it's open.
const STALE_MS = 11 * 60_000
const quietButton =
  'rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-100 disabled:opacity-60 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800'

function summary(data: Overview) {
  if (!data.connected) return 'Connect Garden, the app that runs Vertex Cloud, to see who has used their employee key.'
  if (!data.reported_at) return 'Waiting for Garden. Paste the connection line into its Settings.'
  const when = formatDateTime(data.reported_at)
  if (Date.now() - new Date(data.reported_at).getTime() > STALE_MS) return `Garden is closed or offline. This is how things were on ${when}.`
  return data.sharing ? `Garden is on. Updated ${when}.` : `Garden is open, but employees can't connect because sharing is off. Updated ${when}.`
}

/** Vertex Cloud employees, as reported by the owner's Garden (0010_vertex_cloud.sql). Admins only. */
export function VertexCloudCard() {
  const [data, setData] = useState<Overview | null>(null)
  const [missing, setMissing] = useState(false)
  const [error, setError] = useState('')
  const [line, setLine] = useState('')
  const [copied, setCopied] = useState(false)
  const [busy, setBusy] = useState(false)

  const load = useCallback(async () => {
    if (!supabase) return
    const { data: overview, error: loadError } = await supabase.rpc('vertex_cloud_overview')
    // PGRST202: 0010 hasn't been run yet, so there's nothing to show.
    if (loadError?.code === 'PGRST202') return setMissing(true)
    setMissing(false)
    if (loadError) return setError(errorMessage(loadError))
    setError('')
    setData(overview as Overview)
    if ((overview as Overview).reported_at) setLine('')
  }, [])

  useEffect(() => {
    const refresh = () => void load()
    refresh()
    const timer = setInterval(refresh, 30_000)
    window.addEventListener('focus', refresh)
    return () => {
      clearInterval(timer)
      window.removeEventListener('focus', refresh)
    }
  }, [load])

  if (!supabase || missing) return null
  const client = supabase

  const connect = async () => {
    if (data?.connected && !window.confirm('Make a new connection line? The one Garden uses now stops working.')) return
    setBusy(true)
    const { data: password, error: connectError } = await client.rpc('vertex_cloud_connect')
    if (connectError) setError(errorMessage(connectError))
    else {
      await load()
      setCopied(false)
      setLine(gardenConnection(password as string))
    }
    setBusy(false)
  }
  const disconnect = async () => {
    if (!window.confirm('Disconnect Garden and clear this list? Employees keep their access to Vertex Cloud; that is managed in Garden.')) return
    setBusy(true)
    const { error: disconnectError } = await client.rpc('vertex_cloud_disconnect')
    setLine('')
    await load()
    if (disconnectError) setError(errorMessage(disconnectError))
    setBusy(false)
  }
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(line)
      setCopied(true)
    } catch {
      setError("Couldn't copy it. Select the line and copy it yourself.")
    }
  }

  // Yesterday's count isn't "today" any more.
  const reportedToday = data?.reported_at && new Date(data.reported_at).toDateString() === new Date().toDateString()

  return (
    <Card>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">Vertex Cloud</h2>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">{data ? summary(data) : error ? '' : 'Loading...'}</p>
        </div>
        {data && (
          <div className="flex gap-2">
            <button onClick={() => void connect()} disabled={busy} className={quietButton}>
              {data.connected ? 'New connection line' : 'Connect Garden'}
            </button>
            {data.connected && (
              <button onClick={() => void disconnect()} disabled={busy} className={quietButton}>
                Disconnect
              </button>
            )}
          </div>
        )}
      </div>
      {error && (
        <div className="mt-3">
          <ErrorNote>{error}</ErrorNote>
        </div>
      )}
      {line && (
        <div className="mt-3">
          <label className="text-xs text-slate-500 dark:text-slate-400">
            Paste this into Garden, under Settings, Vertex Cloud employees. It's shown only once.
            <textarea
              readOnly
              rows={3}
              value={line}
              onFocus={(e) => e.target.select()}
              className="mt-1 w-full break-all rounded-lg border border-slate-200 bg-white px-3 py-2 font-mono text-xs text-slate-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
            />
          </label>
          <button onClick={() => void copy()} className={quietButton}>
            {copied ? 'Copied' : 'Copy'}
          </button>
        </div>
      )}
      {data?.reported_at && (
        <ul className="mt-3 divide-y divide-slate-100 dark:divide-slate-800">
          {data.people.map((p) => (
            <li key={p.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
              <div className="min-w-0">
                <p className="text-sm font-medium text-slate-800 dark:text-slate-200">{p.name}</p>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {p.activated_at
                    ? `Since ${formatDateTime(p.activated_at)}${p.pc ? ` on ${p.pc}` : ''}. Last seen ${p.last_seen ? formatDateTime(p.last_seen) : 'unknown'}.${
                        reportedToday ? ` ${p.used_today.toLocaleString()} of ${p.daily_limit.toLocaleString()} tokens today.` : ''
                      }`
                    : "Hasn't used their key yet."}
                </p>
                {p.refused_at && (
                  <p className="text-xs text-rose-600 dark:text-rose-400">
                    Blocked: someone tried this key on another PC{p.refused_pc ? ` (${p.refused_pc})` : ''}, {formatDateTime(p.refused_at)}.
                  </p>
                )}
              </div>
              <Badge>{p.activated_at ? 'Key in use' : 'Not used yet'}</Badge>
            </li>
          ))}
        </ul>
      )}
      {data?.reported_at && data.people.length === 0 && (
        <EmptyNote loading={false} error={null}>
          No employees are registered in Garden.
        </EmptyNote>
      )}
    </Card>
  )
}
