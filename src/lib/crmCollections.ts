import { useCallback, useEffect, useState, useSyncExternalStore } from 'react'
import { activity as sampleActivity } from '../data/activity'
import { appointments as sampleAppointments } from '../data/appointments'
import { invoices as sampleInvoices, payments as samplePayments } from '../data/billing'
import { customers as sampleCustomers } from '../data/customers'
import { financeEntries as sampleFinance } from '../data/finance'
import { leads as sampleLeads } from '../data/leads'
import { notes as sampleNotes } from '../data/notes'
import { tasks as sampleTasks } from '../data/tasks'
import type { ActivityItem, Appointment, Customer, FinanceEntry, Invoice, Lead, Note, Payment, Task } from '../data/types'
import { useCrmMode } from './crmMode'
import { errorMessage } from './errors'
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
  // An explicit undefined means "clear this field".
  for (const [key, value] of Object.entries(data)) out[toSnake(key)] = value === undefined ? null : value
  return out
}

const PAGE_SIZE = 1000 // Supabase returns at most this many rows per request.

interface CollectionConfig<T> {
  table: string
  orderField: string
  ascending?: boolean
  samples: T[]
}

// One table, in two flavours:
//  - the real CRM reads and writes Supabase, and never shows sample data;
//  - the public demo (and a build with no Supabase project) uses an in-memory
//    copy of src/data that resets on reload.
function createCollection<T extends { id: string }>({ table, orderField, ascending = false, samples }: CollectionConfig<T>) {
  let memory = samples
  const memoryListeners = new Set<() => void>()
  const setMemory = (next: T[]) => {
    memory = next
    memoryListeners.forEach((listener) => listener())
  }
  const subscribeMemory = (listener: () => void) => {
    memoryListeners.add(listener)
    return () => void memoryListeners.delete(listener)
  }

  return function useCollection(max?: number) {
    const { demo } = useCrmMode()
    const client = demo ? null : supabase
    const sampleRows = useSyncExternalStore(subscribeMemory, () => memory)
    const [rows, setRows] = useState<T[]>([])
    const [loading, setLoading] = useState(Boolean(client))
    const [error, setError] = useState<string | null>(null)

    const refresh = useCallback(async () => {
      if (!client) return
      const all: Record<string, unknown>[] = []
      for (let from = 0; ; from += PAGE_SIZE) {
        const to = from + Math.min(PAGE_SIZE, max ?? PAGE_SIZE) - 1
        const { data, error: loadError } = await client
          .from(table)
          .select('*')
          .order(toSnake(orderField), { ascending })
          .order('id')
          .range(from, to)
        if (loadError) {
          setError(`Couldn't load ${table}. ${errorMessage(loadError)}`)
          setLoading(false)
          return
        }
        all.push(...data)
        if (max || data.length < PAGE_SIZE) break
      }
      setRows(all.map((row) => fromRow<T>(row)))
      setError(null)
      setLoading(false)
    }, [client, max])

    useEffect(() => {
      if (!client) return
      let timer: ReturnType<typeof setTimeout> | undefined
      // Bulk changes (the prospect finder) arrive one event per row.
      const refreshSoon = () => {
        clearTimeout(timer)
        timer = setTimeout(() => void refresh(), 250)
      }
      void refresh()

      // Several components can mount the same table at once, so each hook gets
      // its own uniquely named channel (re-using a subscribed name throws).
      const channel = client
        .channel(`crm-${table}-${Math.random().toString(36).slice(2)}`)
        .on('postgres_changes', { event: '*', schema: 'public', table }, refreshSoon)
        .subscribe()
      // Catches anything missed while the laptop slept or the network dropped.
      window.addEventListener('focus', refreshSoon)

      return () => {
        clearTimeout(timer)
        window.removeEventListener('focus', refreshSoon)
        void client.removeChannel(channel)
      }
    }, [client, refresh])

    // These reject with a readable message when nothing was saved. Row Level
    // Security hides forbidden rows instead of failing, so "no rows changed"
    // has to be treated as a failure too.
    const add = async (data: Omit<T, 'id'>) => {
      if (!client) {
        setMemory([{ id: crypto.randomUUID(), ...data } as unknown as T, ...memory])
        return
      }
      const { error: saveError } = await client.from(table).insert(toRow(data as Record<string, unknown>))
      if (saveError) throw new Error(errorMessage(saveError))
      await refresh()
    }

    const update = async (id: string, patch: Partial<Omit<T, 'id'>>) => {
      if (!client) {
        setMemory(memory.map((row) => (row.id === id ? { ...row, ...patch } : row)))
        return
      }
      const { data, error: saveError } = await client
        .from(table)
        .update(toRow({ ...patch, updatedAt: new Date().toISOString() }))
        .eq('id', id)
        .select('id')
      if (saveError) throw new Error(errorMessage(saveError))
      await refresh()
      if (data.length === 0) throw new Error('Not saved. It may have been deleted, or your access has changed.')
    }

    const remove = async (id: string) => {
      if (!client) {
        setMemory(memory.filter((row) => row.id !== id))
        return
      }
      const { data, error: saveError } = await client.from(table).delete().eq('id', id).select('id')
      if (saveError) throw new Error(errorMessage(saveError))
      await refresh()
      if (data.length === 0) throw new Error('Not deleted. It may already be gone, or only an admin can delete it.')
    }

    const data = client ? rows : max ? sampleRows.slice(0, max) : sampleRows
    return { data, loading, error, refresh, add, update, remove }
  }
}

export const useLeads = createCollection<Lead>({ table: 'leads', orderField: 'createdAt', samples: sampleLeads })
export const useCustomers = createCollection<Customer>({ table: 'customers', orderField: 'since', samples: sampleCustomers })
export const useInvoices = createCollection<Invoice>({ table: 'invoices', orderField: 'issuedOn', samples: sampleInvoices })
export const usePayments = createCollection<Payment>({ table: 'invoice_payments', orderField: 'paidOn', samples: samplePayments })
export const useFinanceEntries = createCollection<FinanceEntry>({ table: 'finance_entries', orderField: 'entryDate', samples: sampleFinance })
export const useAppointments = createCollection<Appointment>({
  table: 'appointments',
  orderField: 'date',
  ascending: true,
  samples: sampleAppointments,
})
export const useTasks = createCollection<Task>({
  table: 'tasks',
  orderField: 'dueDate',
  ascending: true,
  samples: sampleTasks,
})
export const useNotes = createCollection<Note>({ table: 'notes', orderField: 'createdAt', samples: sampleNotes })
export const useActivity = createCollection<ActivityItem>({
  table: 'activity',
  orderField: 'timestamp',
  samples: sampleActivity,
})

/** Creates a customer from a lead and marks the lead Won, as one step (0003_employee_access.sql). */
export async function convertLead(id: string) {
  if (!supabase) throw new Error('Supabase is not configured (see .env.example).')
  const { error } = await supabase.rpc('convert_lead', { lead: id })
  if (error) throw new Error(errorMessage(error))
}

/** True when edits are saved to Supabase: configured, and not the public demo. */
export function useBackendConfigured() {
  const { demo } = useCrmMode()
  return isSupabaseConfigured && !demo
}
