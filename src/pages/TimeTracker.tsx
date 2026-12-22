import { ChevronLeft, ChevronRight, Download } from 'lucide-react'
import { useEffect, useState, type FormEvent } from 'react'
import RecordDialog, { type Field, type Values } from '../components/RecordDialog'
import { AddButton, Card, EditButton, EmptyNote, ErrorNote } from '../components/ui'
import { useAuth } from '../lib/AuthContext'
import { errorMessage } from '../lib/errors'
import { formatDate } from '../lib/format'
import { supabase } from '../lib/supabase'
import { useMe } from '../lib/team'
import {
  downloadCsv,
  duration,
  formatDuration,
  useTimeEntries,
  weekStart,
  type TimeEntry,
} from '../lib/timeEntries'

const LONG_SHIFT = 12 * 60 * 60 * 1000

const clock = (iso: string) => new Date(iso).toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' })
const localDay = (iso: string) => new Date(iso).toLocaleDateString('en-CA')
/** ISO -> the "2026-12-15T09:30" a datetime-local input expects, in local time. */
const toInput = (iso: string) =>
  `${localDay(iso)}T${new Date(iso).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })}`

const iconButton =
  'rounded-lg border border-slate-200 p-2 text-slate-600 hover:bg-slate-100 disabled:opacity-40 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800'

function Timer({ running, now, onChange }: { running: TimeEntry | null; now: number; onChange: () => Promise<void> }) {
  const [note, setNote] = useState(running?.note ?? '')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    if (!supabase) return
    setBusy(true)
    setError('')
    const { error: failed } = await supabase.rpc(running ? 'clock_out' : 'clock_in', { work_note: note })
    if (failed) setError(errorMessage(failed))
    await onChange()
    setBusy(false)
  }

  const elapsed = running ? duration(running, now) : 0
  return (
    <Card>
      <form onSubmit={submit} className="flex flex-col gap-4 lg:flex-row lg:items-end">
        <div className="lg:w-52">
          <p className="text-sm text-slate-500 dark:text-slate-400">
            {running ? `Clocked in at ${clock(running.started_at)}` : 'Not clocked in'}
          </p>
          <p className="mt-1 text-3xl font-semibold tabular-nums text-slate-900 dark:text-slate-100">
            {formatDuration(elapsed, !!running)}
          </p>
        </div>
        <label className="flex-1 text-xs font-medium text-slate-600 dark:text-slate-400">
          What are you working on?
          <input
            value={note}
            maxLength={500}
            onChange={(e) => setNote(e.target.value)}
            placeholder="Optional"
            className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 placeholder:text-slate-400 focus:border-blue-400 focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
          />
        </label>
        <button
          disabled={busy}
          className={`rounded-lg px-6 py-2 text-sm font-medium text-white disabled:opacity-60 ${
            running ? 'bg-rose-600 hover:bg-rose-500' : 'bg-blue-600 hover:bg-blue-500'
          }`}
        >
          {busy ? 'Saving...' : running ? 'Clock out' : 'Clock in'}
        </button>
      </form>
      {elapsed > LONG_SHIFT && (
        <p className="mt-3 text-sm text-amber-700 dark:text-amber-300">
          You've been clocked in for over 12 hours. If you forgot to clock out, clock out now and ask an admin to correct
          the time.
        </p>
      )}
      {error && (
        <p role="alert" className="mt-3 text-sm text-rose-600 dark:text-rose-400">
          {error}
        </p>
      )}
    </Card>
  )
}

export default function TimeTracker() {
  const { user } = useAuth()
  const { isAdmin } = useMe()
  const [offset, setOffset] = useState(0)
  const [person, setPerson] = useState('')
  const [editing, setEditing] = useState<TimeEntry | 'new' | null>(null)
  const { entries, running, people, loading, error, refresh } = useTimeEntries(user?.id, offset)
  const [now, setNow] = useState(() => Date.now())

  // Tick every second while anyone is clocked in, so their hours count up live.
  const anyoneWorking = entries.some((e) => !e.ended_at) || !!running
  useEffect(() => {
    setNow(Date.now())
    const id = setInterval(() => setNow(Date.now()), anyoneWorking ? 1_000 : 30_000)
    return () => clearInterval(id)
  }, [anyoneWorking])

  if (!supabase) {
    return (
      <Card>
        <p className="text-sm text-slate-500 dark:text-slate-400">The time tracker needs a connected Supabase project.</p>
      </Card>
    )
  }
  const client = supabase

  // Current name first, so a rename shows everywhere; the stored one covers removed accounts.
  const nameOf = (e: TimeEntry) => people.find((p) => p.id === e.user_id)?.name || e.person_name || 'Unknown'
  const keyOf = (e: TimeEntry) => e.user_id ?? e.person_name
  const visible = isAdmin && person ? entries.filter((e) => keyOf(e) === person) : entries
  const total = visible.reduce((sum, e) => sum + duration(e, now), 0)

  const byPerson = new Map<string, { name: string; ms: number; running: boolean }>()
  for (const e of entries) {
    const row = byPerson.get(keyOf(e)) ?? { name: nameOf(e), ms: 0, running: false }
    byPerson.set(keyOf(e), { ...row, ms: row.ms + duration(e, now), running: row.running || !e.ended_at })
  }
  const byDay = new Map<string, TimeEntry[]>()
  for (const e of visible) byDay.set(localDay(e.started_at), [...(byDay.get(localDay(e.started_at)) ?? []), e])

  const from = weekStart(offset)
  const to = new Date(from.getFullYear(), from.getMonth(), from.getDate() + 6)
  const short = (d: Date) => d.toLocaleDateString(undefined, { month: 'short', day: 'numeric' })

  const current = editing === 'new' ? null : editing
  const fields: Field[] = [
    {
      name: 'user',
      label: 'Employee',
      type: 'select',
      required: !current || current.user_id !== null,
      options: [
        ...(current?.user_id === null ? [{ value: '', label: current.person_name || 'Removed account' }] : []),
        ...(current?.user_id && !people.some((p) => p.id === current.user_id)
          ? [{ value: current.user_id, label: current.person_name }]
          : []),
        ...people.map((p) => ({ value: p.id, label: p.name })),
      ],
    },
    { name: 'start', label: 'Start', type: 'datetime-local', required: true, half: true },
    { name: 'end', label: 'End (blank if still running)', type: 'datetime-local', half: true },
    { name: 'note', label: 'Note', maxLength: 500 },
  ]

  const save = async (v: Values) => {
    // The inputs stop at minutes: leave a time alone unless it was changed, so
    // fixing a note doesn't shave seconds off someone's hours.
    const time = (value: string, original?: string | null) =>
      !value ? null : original && toInput(original) === value ? original : new Date(value).toISOString()
    const row = {
      user_id: v.user || null,
      started_at: time(v.start, current?.started_at),
      ended_at: time(v.end, current?.ended_at),
      note: v.note,
    }
    const query = current
      ? client.from('time_entries').update(row).eq('id', current.id).select('id')
      : client.from('time_entries').insert(row).select('id')
    const { data, error: failed } = await query
    if (failed) throw new Error(errorMessage(failed))
    if (!data.length) throw new Error('Not saved. The entry may have been deleted, or you are no longer an admin.')
    await refresh()
  }

  const remove = async (id: string) => {
    const { data, error: failed } = await client.from('time_entries').delete().eq('id', id).select('id')
    if (failed) throw new Error(errorMessage(failed))
    await refresh()
    if (!data.length) throw new Error('Not deleted. It may already be gone.')
  }

  const exportWeek = () =>
    downloadCsv(`vertex-hours-${from.toLocaleDateString('en-CA')}.csv`, [
      ['Employee', 'Date', 'Start', 'End', 'Hours', 'Note', 'Edited by'],
      ...[...visible].reverse().map((e) => [
        nameOf(e),
        localDay(e.started_at),
        toInput(e.started_at).slice(11),
        // Include the date when a shift runs past midnight.
        e.ended_at ? toInput(e.ended_at).slice(localDay(e.ended_at) === localDay(e.started_at) ? 11 : 0).replace('T', ' ') : 'Still running',
        e.ended_at ? (duration(e, now) / 3_600_000).toFixed(2) : '',
        e.note,
        e.edited_by ?? '',
      ]),
    ])

  return (
    <div className="space-y-6">
      <ErrorNote>{error}</ErrorNote>
      {/* Remounts when the timer starts or stops, so the note field starts fresh. */}
      <Timer key={running?.id ?? 'stopped'} running={running} now={now} onChange={refresh} />

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <button onClick={() => setOffset(offset - 1)} aria-label="Previous week" className={iconButton}>
            <ChevronLeft size={16} />
          </button>
          <button onClick={() => setOffset(offset + 1)} disabled={offset === 0} aria-label="Next week" className={iconButton}>
            <ChevronRight size={16} />
          </button>
          <p className="ml-1 text-sm font-medium text-slate-700 dark:text-slate-200">
            {offset === 0 ? 'This week' : `${short(from)} – ${short(to)}`}
            <span className="text-slate-400"> · {loading ? '–' : formatDuration(total)}</span>
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={exportWeek}
            disabled={visible.length === 0}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-2 text-sm font-medium text-slate-600 hover:bg-slate-100 disabled:opacity-40 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
          >
            <Download size={15} /> Export
          </button>
          {isAdmin && <AddButton onClick={() => setEditing('new')}>Add entry</AddButton>}
        </div>
      </div>

      {isAdmin && byPerson.size > 0 && (
        <Card>
          <h2 className="mb-3 text-sm font-semibold text-slate-900 dark:text-slate-100">Hours by employee</h2>
          <ul className="divide-y divide-slate-100 dark:divide-slate-800">
            {[...byPerson].map(([key, row]) => (
              <li key={key}>
                <button
                  onClick={() => setPerson(person === key ? '' : key)}
                  aria-pressed={person === key}
                  className={`flex w-full items-center justify-between gap-3 rounded-lg px-2 py-2.5 text-left text-sm hover:bg-slate-50 dark:hover:bg-slate-800/50 ${
                    person === key ? 'bg-blue-50 dark:bg-blue-500/10' : ''
                  }`}
                >
                  <span className="font-medium text-slate-800 dark:text-slate-200">
                    {row.name}
                    {row.running && (
                      <span className="ml-2 inline-flex items-center gap-1.5 text-xs font-normal text-emerald-600 dark:text-emerald-400">
                        <span className="relative flex h-2 w-2" aria-hidden="true">
                          <span className="absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75 motion-safe:animate-ping" />
                          <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-500" />
                        </span>
                        Working now
                      </span>
                    )}
                  </span>
                  <span className={`tabular-nums ${row.running ? 'text-emerald-600 dark:text-emerald-400' : 'text-slate-600 dark:text-slate-300'}`}>
                    {formatDuration(row.ms, row.running)}
                  </span>
                </button>
              </li>
            ))}
          </ul>
          <p className="mt-2 text-xs text-slate-400">
            {person ? 'Select the name again to show everyone.' : 'Select a name to see only their entries.'}
          </p>
        </Card>
      )}

      {visible.length === 0 && (
        <EmptyNote loading={loading} error={error}>
          No hours recorded this week.
        </EmptyNote>
      )}
      {[...byDay].map(([day, items]) => (
        <Card key={day}>
          <div className="mb-2 flex items-baseline justify-between">
            <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">{formatDate(day)}</h2>
            <span className="text-sm tabular-nums text-slate-500 dark:text-slate-400">
              {formatDuration(items.reduce((sum, e) => sum + duration(e, now), 0))}
            </span>
          </div>
          <ul className="divide-y divide-slate-100 dark:divide-slate-800">
            {items.map((e) => (
              <li key={e.id} className="flex items-center justify-between gap-3 py-2.5 text-sm">
                <div className="min-w-0">
                  <p className="break-words font-medium text-slate-800 dark:text-slate-200">
                    {isAdmin ? nameOf(e) : e.note || 'No note'}
                  </p>
                  <p className="break-words text-xs text-slate-500 dark:text-slate-400">
                    {clock(e.started_at)} – {e.ended_at ? clock(e.ended_at) : 'now'}
                    {isAdmin && e.note && ` · ${e.note}`}
                    {e.edited_by && ` · Edited by ${e.edited_by}`}
                  </p>
                </div>
                <div className="flex shrink-0 items-center gap-2">
                  <span className="tabular-nums text-slate-700 dark:text-slate-300">{formatDuration(duration(e, now), !e.ended_at)}</span>
                  {isAdmin && <EditButton label={`${nameOf(e)}, ${clock(e.started_at)}`} onClick={() => setEditing(e)} />}
                </div>
              </li>
            ))}
          </ul>
        </Card>
      ))}

      {editing && (
        <RecordDialog
          title={current ? 'Correct time entry' : 'Add time entry'}
          fields={fields}
          initial={{
            user: current ? (current.user_id ?? '') : (people[0]?.id ?? ''),
            start: current ? toInput(current.started_at) : '',
            end: current?.ended_at ? toInput(current.ended_at) : '',
            note: current?.note ?? '',
          }}
          onSave={save}
          onDelete={current ? () => remove(current.id) : undefined}
          onClose={() => setEditing(null)}
        />
      )}
    </div>
  )
}
