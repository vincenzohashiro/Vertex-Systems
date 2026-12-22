import { useCallback, useEffect, useState } from 'react'
import { errorMessage } from './errors'
import { supabase } from './supabase'

export interface TimeEntry {
  id: string
  user_id: string | null
  person_name: string
  started_at: string
  ended_at: string | null
  note: string
  edited_by: string | null
}

export interface Person {
  id: string
  name: string
}

const COLUMNS = 'id, user_id, person_name, started_at, ended_at, note, edited_by'

/** Monday 00:00 of the week `offset` weeks from this one, in the viewer's timezone. */
export function weekStart(offset: number) {
  const now = new Date()
  const daysSinceMonday = (now.getDay() + 6) % 7
  return new Date(now.getFullYear(), now.getMonth(), now.getDate() - daysSinceMonday + offset * 7)
}

/** Milliseconds worked; a running entry counts up to `now`. */
export const duration = (entry: TimeEntry, now: number) =>
  Math.max(0, (entry.ended_at ? Date.parse(entry.ended_at) : now) - Date.parse(entry.started_at))

/** 8100000 -> "2h 15m" */
/** "8h 05m", or "8h 05m 09s" with seconds for a clock that is still running. */
export function formatDuration(ms: number, seconds = false) {
  const minutes = Math.floor(ms / 60000)
  const base = `${Math.floor(minutes / 60)}h ${String(minutes % 60).padStart(2, '0')}m`
  return seconds ? `${base} ${String(Math.floor(ms / 1000) % 60).padStart(2, '0')}s` : base
}

/**
 * One week of time entries plus the signed-in person's running timer. Row
 * Level Security decides whose entries come back (0004_time_tracker.sql).
 * An entry belongs to the week it started in.
 */
export function useTimeEntries(userId: string | undefined, offset: number) {
  const [state, setState] = useState<{ offset: number; entries: TimeEntry[] } | null>(null)
  const [running, setRunning] = useState<TimeEntry | null>(null)
  const [people, setPeople] = useState<Person[]>([])
  const [error, setError] = useState<string | null>(null)

  const refresh = useCallback(async () => {
    if (!supabase || !userId) return
    const [week, timer, team] = await Promise.all([
      supabase
        .from('time_entries')
        .select(COLUMNS)
        .gte('started_at', weekStart(offset).toISOString())
        .lt('started_at', weekStart(offset + 1).toISOString())
        .order('started_at', { ascending: false }),
      supabase.from('time_entries').select(COLUMNS).eq('user_id', userId).is('ended_at', null).maybeSingle(),
      supabase.from('team_members').select('id, full_name, email').eq('status', 'approved').order('full_name'),
    ])
    const failed = week.error ?? timer.error ?? team.error
    if (failed) {
      setError(`Couldn't load time entries. ${errorMessage(failed)}`)
      return
    }
    setState({ offset, entries: week.data ?? [] })
    setRunning(timer.data)
    setPeople((team.data ?? []).map((m) => ({ id: m.id, name: m.full_name || m.email })))
    setError(null)
  }, [userId, offset])

  useEffect(() => {
    if (!supabase) return
    const client = supabase
    const load = () => void refresh()
    load()
    const channel = client
      .channel(`time-${Math.random().toString(36).slice(2)}`)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'time_entries' }, load)
      .subscribe()
    window.addEventListener('focus', load)
    return () => {
      window.removeEventListener('focus', load)
      void client.removeChannel(channel)
    }
  }, [refresh])

  // Never show one week's hours under another week's heading.
  const loaded = state?.offset === offset
  return { entries: loaded ? state.entries : [], running, people, loading: !loaded && !error, error, refresh }
}

/** Downloads entries as a spreadsheet-friendly file, e.g. for payroll. */
export function downloadCsv(filename: string, rows: string[][]) {
  const cell = (value: string) => {
    // A leading = + - @ would run as a formula when opened in Excel.
    const safe = /^[=+\-@\t\r]/.test(value) ? `'${value}` : value
    return `"${safe.replace(/"/g, '""')}"`
  }
  // The byte-order mark makes Excel read accented names correctly.
  const csv = '﻿' + rows.map((row) => row.map(cell).join(',')).join('\r\n')
  const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }))
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  link.click()
  URL.revokeObjectURL(url)
}

/**
 * The signed-in person's timer and today's total, for the sidebar's clock-in
 * widget. Stays in step with the Time page through realtime.
 */
export function useMyTimer(userId: string | undefined) {
  const [entries, setEntries] = useState<TimeEntry[]>([])
  const [loaded, setLoaded] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const refresh = useCallback(async () => {
    if (!supabase || !userId) return
    const midnight = new Date()
    midnight.setHours(0, 0, 0, 0)
    const { data, error: failed } = await supabase
      .from('time_entries')
      .select(COLUMNS)
      .eq('user_id', userId)
      // Today's entries, plus a timer left running since yesterday.
      .or(`started_at.gte.${midnight.toISOString()},ended_at.is.null`)
    if (failed) {
      setError(errorMessage(failed))
      return
    }
    setEntries(data ?? [])
    setLoaded(true)
    setError(null)
  }, [userId])

  useEffect(() => {
    if (!supabase || !userId) return
    const client = supabase
    const load = () => void refresh()
    load()
    const channel = client
      .channel(`my-time-${Math.random().toString(36).slice(2)}`)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'time_entries', filter: `user_id=eq.${userId}` }, load)
      .subscribe()
    window.addEventListener('focus', load)
    return () => {
      window.removeEventListener('focus', load)
      void client.removeChannel(channel)
    }
  }, [refresh, userId])

  const clock = async (action: 'clock_in' | 'clock_out') => {
    if (!supabase) return
    const { error: failed } = await supabase.rpc(action, action === 'clock_in' ? { work_note: '' } : {})
    if (failed) throw failed
    await refresh()
  }

  return { entries, running: entries.find((e) => !e.ended_at) ?? null, loaded, error, clock }
}

/** Time worked today: entries from before midnight only count from midnight. */
export function workedToday(entries: TimeEntry[], now: number) {
  const midnight = new Date(now)
  midnight.setHours(0, 0, 0, 0)
  const from = midnight.getTime()
  return entries.reduce((sum, e) => {
    const end = e.ended_at ? Date.parse(e.ended_at) : now
    return sum + Math.max(0, end - Math.max(from, Date.parse(e.started_at)))
  }, 0)
}

/** 3725000 -> "1:02:05" */
export function formatStopwatch(ms: number) {
  const seconds = Math.floor(ms / 1000)
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${Math.floor(seconds / 3600)}:${pad(Math.floor(seconds / 60) % 60)}:${pad(seconds % 60)}`
}
