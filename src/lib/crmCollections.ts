import { useEffect, useState } from 'react'
import { activity as mockActivity } from '../data/activity'
import { appointments as mockAppointments } from '../data/appointments'
import { customers as mockCustomers } from '../data/customers'
import { leads as mockLeads } from '../data/leads'
import { notes as mockNotes } from '../data/notes'
import { tasks as mockTasks } from '../data/tasks'
import type { ActivityItem, Appointment, Customer, Lead, Note, Task } from '../data/types'
import { useCrmMode } from './crmMode'
import { isSupabaseConfigured, supabase } from './supabase'

// Table columns are snake_case; the app's types are camelCase. `with` is a
// reserved word in SQL, so appointments store it as `with_name`.
const columnOverrides: Record<string, string> = { with: 'with_name' }
const fieldOverrides = Object.fromEntries(Object.entries(columnOverrides).map(([f, c]) => [c, f]))

const toSnake = (key: string) => columnOverrides[key] ?? key.replace(/[A-Z]/g, (c) => `_${c.toLowerCase()}`)
const toCamel = (key: string) => fieldOverrides[key] ?? key.replace(/_([a-z])/g, (_, c: string) => c.toUpperCase())

// Shallow on purpose: jsonb columns (scoreBreakdown, signals) already hold
// camelCase keys, and must come back untouched.
function fromRow<T>(row: Record<string, unknown>): T {
  const out: Record<string, unknown> = {}
  for (const [key, value] of Object.entries(row)) {
    // Postgres nulls become "absent" so optional fields stay honestly optional.
    if (value !== null) out[toCamel(key)] = value
  }
  return out as T
}

function toRow(data: Record<string, unknown>) {
  const out: Record<string, unknown> = {}
  for (const [key, value] of Object.entries(data)) {
    if (value !== undefined) out[toSnake(key)] = value
  }
  return out
}

// Generic live-collection hook backing every CRM list in the app.
//
// PLACEHOLDER MODE: until a real Supabase project is wired up (see
// .env.example), this returns the local mock data untouched so the demo
// keeps working with zero setup. Once VITE_SUPABASE_URL and
// VITE_SUPABASE_ANON_KEY are set, it loads from Postgres and re-fetches
// whenever a row in the table changes (Supabase Realtime).
function useLiveCollection<T extends { id: string }>(
  table: string,
  orderField: string,
  fallback: T[],
  max?: number,
) {
  const { demo } = useCrmMode()
  const [data, setData] = useState<T[]>(fallback)
  const [loading, setLoading] = useState(isSupabaseConfigured && !demo)
  const [error, setError] = useState<string | null>(null)
  const [live, setLive] = useState(false)

  useEffect(() => {
    // The public demo always shows the bundled sample data.
    if (!supabase || demo) return
    const client = supabase
    let cancelled = false

    const load = async () => {
      let query = client.from(table).select('*').order(toSnake(orderField), { ascending: false })
      if (max) query = query.limit(max)
      const { data: rows, error: loadError } = await query
      if (cancelled) return
      if (loadError) {
        setError(loadError.message)
      } else {
        setData((rows ?? []).map((row) => fromRow<T>(row)))
        setError(null)
        setLive(true)
      }
      setLoading(false)
    }

    void load()

    // Several components can mount the same table at once, so each hook gets
    // its own uniquely named channel (re-using a subscribed name throws).
    const channel = client
      .channel(`crm-${table}-${Math.random().toString(36).slice(2)}`)
      .on('postgres_changes', { event: '*', schema: 'public', table }, () => void load())
      .subscribe()

    return () => {
      cancelled = true
      void client.removeChannel(channel)
    }
  }, [table, orderField, max, demo])

  return { data, loading, error, live }
}

function requireClient() {
  if (!supabase) throw new Error('Supabase is not configured (see .env.example).')
  return supabase
}

function unwrap(result: { error: { message: string } | null }) {
  if (result.error) throw new Error(result.error.message)
}

function collectionApi<T extends { id: string }>(table: string) {
  return {
    add: async (data: Omit<T, 'id'>) =>
      unwrap(await requireClient().from(table).insert(toRow(data as Record<string, unknown>))),
    update: async (id: string, data: Partial<Omit<T, 'id'>>) =>
      unwrap(
        await requireClient()
          .from(table)
          .update(toRow({ ...data, updatedAt: new Date().toISOString() }))
          .eq('id', id),
      ),
    remove: async (id: string) => unwrap(await requireClient().from(table).delete().eq('id', id)),
  }
}

export const useLeads = () => useLiveCollection<Lead>('leads', 'createdAt', mockLeads)
export const leadsApi = collectionApi<Lead>('leads')

export const useCustomers = () => useLiveCollection<Customer>('customers', 'since', mockCustomers)
export const customersApi = collectionApi<Customer>('customers')

export const useAppointments = () => useLiveCollection<Appointment>('appointments', 'date', mockAppointments)
export const appointmentsApi = collectionApi<Appointment>('appointments')

export const useTasks = () => useLiveCollection<Task>('tasks', 'dueDate', mockTasks)
export const tasksApi = collectionApi<Task>('tasks')

export const useNotes = () => useLiveCollection<Note>('notes', 'createdAt', mockNotes)
export const notesApi = collectionApi<Note>('notes')

export const useActivity = (max = 50) => useLiveCollection<ActivityItem>('activity', 'timestamp', mockActivity, max)
export const activityApi = collectionApi<ActivityItem>('activity')

/** True when edits should be saved to Supabase: configured, and not the public demo. */
export function useBackendConfigured() {
  const { demo } = useCrmMode()
  return isSupabaseConfigured && !demo
}
