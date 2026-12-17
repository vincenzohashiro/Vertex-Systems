import { Link } from 'react-router-dom'
import { useEffect, useState } from 'react'
import { useAuth } from '../lib/AuthContext'
import { useCrmMode } from '../lib/crmMode'
import { errorMessage } from '../lib/errors'
import { formatDuration, formatStopwatch, useMyTimer, workedToday, type TimeEntry } from '../lib/timeEntries'

const LONG_SHIFT = 12 * 60 * 60 * 1000

/** Clock in and out from the sidebar, with the running time and today's total. */
export default function ClockWidget({ onNavigate }: { onNavigate?: () => void }) {
  const { demo } = useCrmMode()
  return demo ? <DemoClock /> : <LiveClock onNavigate={onNavigate} />
}

function LiveClock({ onNavigate }: { onNavigate?: () => void }) {
  const { user } = useAuth()
  const { base } = useCrmMode()
  const { entries, running, loaded, error, clock } = useMyTimer(user?.id)
  if (!user) return null
  return (
    <ClockCard
      entries={entries}
      running={running}
      ready={loaded}
      loadError={error}
      onToggle={() => clock(running ? 'clock_out' : 'clock_in')}
      timeLink={{ to: `${base}/time`, onClick: onNavigate }}
    />
  )
}

// The public demo has no time tracking in the database: the widget works, but
// only in this tab.
function DemoClock() {
  const [entries, setEntries] = useState<TimeEntry[]>([])
  const running = entries.find((e) => !e.ended_at) ?? null
  return (
    <ClockCard
      entries={entries}
      running={running}
      ready
      loadError={null}
      onToggle={async () => {
        const now = new Date().toISOString()
        setEntries((list) =>
          running
            ? list.map((e) => (e === running ? { ...e, ended_at: now } : e))
            : [...list, { id: now, user_id: null, person_name: '', started_at: now, ended_at: null, note: '', edited_by: null }],
        )
      }}
    />
  )
}

function ClockCard({
  entries,
  running,
  ready,
  loadError,
  onToggle,
  timeLink,
}: {
  entries: TimeEntry[]
  running: TimeEntry | null
  ready: boolean
  loadError: string | null
  onToggle: () => Promise<void>
  timeLink?: { to: string; onClick?: () => void }
}) {
  const [now, setNow] = useState(() => Date.now())
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  // Tick every second while the timer runs; once a minute keeps today's total fresh otherwise.
  useEffect(() => {
    const id = window.setInterval(() => setNow(Date.now()), running ? 1000 : 60_000)
    return () => window.clearInterval(id)
  }, [running])

  const toggle = async () => {
    setBusy(true)
    setError('')
    try {
      await onToggle()
    } catch (err) {
      setError(errorMessage(err))
    }
    setBusy(false)
  }

  const session = running ? Math.max(0, now - Date.parse(running.started_at)) : 0
  const today = workedToday(entries, now)
  const startedAt = running && new Date(running.started_at).toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' })

  return (
    <section
      aria-label="Time clock"
      className="mx-3 mb-4 rounded-xl border border-slate-200 bg-slate-50 p-3 dark:border-slate-800 dark:bg-slate-800/40"
    >
      <p className="flex items-center gap-1.5 text-xs font-medium text-slate-500 dark:text-slate-400">
        <span
          aria-hidden
          className={`h-2 w-2 rounded-full ${running ? 'bg-emerald-500' : 'bg-slate-300 dark:bg-slate-600'}`}
        />
        {running ? `Clocked in at ${startedAt}` : 'Not clocked in'}
      </p>
      <p
        className="mt-1 font-display text-2xl font-semibold tabular-nums text-slate-900 dark:text-slate-100">
        {formatStopwatch(session)}
      </p>
      <p className="text-xs text-slate-500 dark:text-slate-400">
        Today:{' '}
        <span className="font-medium tabular-nums text-slate-700 dark:text-slate-300">{formatDuration(today)}</span>
        {timeLink && (
          <>
            {' · '}
            <Link to={timeLink.to} onClick={timeLink.onClick} className="text-blue-600 hover:underline dark:text-blue-400">
              My hours
            </Link>
          </>
        )}
      </p>
      <button
        type="button"
        onClick={() => void toggle()}
        disabled={busy || !ready}
        className={`mt-3 w-full rounded-lg px-3 py-2 text-sm font-medium transition-[background-color,transform] duration-150 active:scale-[0.97] disabled:opacity-60 ${
          running
            ? 'border border-rose-200 bg-white text-rose-600 hover:bg-rose-50 dark:border-rose-500/30 dark:bg-transparent dark:text-rose-400 dark:hover:bg-rose-500/10'
            : 'bg-blue-600 text-white hover:bg-blue-500'
        }`}
      >
        {busy ? 'Saving...' : !ready ? 'Loading...' : running ? 'Clock out' : 'Clock in'}
      </button>
      {session > LONG_SHIFT && (
        <p className="mt-2 text-xs text-amber-700 dark:text-amber-300">Over 12 hours. Forgot to clock out?</p>
      )}
      {(error || loadError) && (
        <p role="alert" className="mt-2 text-xs text-rose-600 dark:text-rose-400">
          {error || loadError}
        </p>
      )}
    </section>
  )
}
