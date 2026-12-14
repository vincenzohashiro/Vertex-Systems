import { CalendarClock, MapPin } from 'lucide-react'
import { useState } from 'react'
import RecordDialog, { type Field, type Values } from '../components/RecordDialog'
import { AddButton, Card, EditButton, EmptyNote, ErrorNote } from '../components/ui'
import type { Appointment, AppointmentType } from '../data/types'
import { useAppointments } from '../lib/crmCollections'
import { useCrmMode } from '../lib/crmMode'
import { formatDate, today } from '../lib/format'

const typeColors: Record<string, string> = {
  Call: 'bg-sky-50 text-sky-700 dark:bg-sky-500/10 dark:text-sky-300',
  Demo: 'bg-blue-50 text-blue-700 dark:bg-blue-500/10 dark:text-blue-300',
  Meeting: 'bg-emerald-50 text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-300',
  'Follow-up': 'bg-amber-50 text-amber-700 dark:bg-amber-500/10 dark:text-amber-300',
}

const fields: Field[] = [
  { name: 'title', label: 'Title', required: true },
  { name: 'with', label: 'With', placeholder: 'Person or company', half: true },
  { name: 'type', label: 'Type', type: 'select', options: ['Call', 'Demo', 'Meeting', 'Follow-up'], half: true },
  { name: 'date', label: 'Date', type: 'date', required: true, half: true },
  { name: 'time', label: 'Time', type: 'time', required: true, half: true },
  { name: 'duration', label: 'Length (minutes)', type: 'number', min: 1, required: true, half: true },
  { name: 'location', label: 'Location or link', half: true },
]

export default function Appointments() {
  const { data, loading, error, add, update, remove } = useAppointments()
  const { demo } = useCrmMode()
  const [showPast, setShowPast] = useState(false)
  const [editing, setEditing] = useState<Appointment | 'new' | null>(null)
  const current = editing === 'new' ? null : editing

  // The demo's sample dates are fixed, so there it always shows everything.
  const visible = demo ? data : data.filter((a) => (showPast ? a.date < today() : a.date >= today()))
  const sorted = [...visible].sort(
    (a, b) => `${a.date} ${a.time}`.localeCompare(`${b.date} ${b.time}`) * (showPast ? -1 : 1),
  )
  const grouped = new Map<string, Appointment[]>()
  for (const a of sorted) grouped.set(a.date, [...(grouped.get(a.date) ?? []), a])

  const save = (v: Values) => {
    const record = {
      title: v.title,
      with: v.with,
      type: v.type as AppointmentType,
      date: v.date,
      time: v.time,
      duration: Math.round(Number(v.duration)),
      location: v.location,
    }
    return current ? update(current.id, record) : add(record)
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-3">
        <div className="flex gap-2">
          {!demo &&
            [false, true].map((past) => (
              <button
                key={String(past)}
                onClick={() => setShowPast(past)}
                aria-pressed={showPast === past}
                className={`rounded-full px-3 py-1 text-xs font-medium ${
                  showPast === past
                    ? 'bg-blue-600 text-white'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300'
                }`}
              >
                {past ? 'Past' : 'Upcoming'}
              </button>
            ))}
        </div>
        <AddButton onClick={() => setEditing('new')}>Add appointment</AddButton>
      </div>
      <ErrorNote>{error}</ErrorNote>
      {sorted.length === 0 && (
        <EmptyNote loading={loading} error={error}>
          {showPast ? 'No past appointments.' : 'Nothing scheduled.'}
        </EmptyNote>
      )}

      {[...grouped].map(([date, items]) => (
        <div key={date}>
          <h2 className="mb-3 text-sm font-semibold text-slate-500 dark:text-slate-400">{formatDate(date)}</h2>
          <div className="space-y-3">
            {items.map((a) => (
              <Card key={a.id} className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex min-w-0 items-center gap-4">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400">
                    <CalendarClock size={18} />
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-slate-800 dark:text-slate-200">{a.title}</p>
                    <p className="text-xs text-slate-500 dark:text-slate-400">{a.with}</p>
                  </div>
                </div>
                <div className="flex items-center gap-4">
                  <span className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${typeColors[a.type]}`}>{a.type}</span>
                  <div className="text-right">
                    <p className="text-sm font-medium text-slate-700 dark:text-slate-300">
                      {a.time} · {a.duration}m
                    </p>
                    {a.location && (
                      <p className="flex items-center justify-end gap-1 text-xs text-slate-400">
                        <MapPin size={12} className="shrink-0" />
                        <span className="max-w-[12rem] truncate">{a.location}</span>
                      </p>
                    )}
                  </div>
                  <EditButton label={a.title} onClick={() => setEditing(a)} />
                </div>
              </Card>
            ))}
          </div>
        </div>
      ))}

      {editing && (
        <RecordDialog
          title={current ? 'Edit appointment' : 'Add appointment'}
          fields={fields}
          initial={{
            title: current?.title ?? '',
            with: current?.with ?? '',
            type: current?.type ?? 'Call',
            date: current?.date ?? today(),
            time: current?.time ?? '09:00',
            duration: String(current?.duration ?? 30),
            location: current?.location ?? '',
          }}
          onSave={save}
          onDelete={current ? () => remove(current.id) : undefined}
          onClose={() => setEditing(null)}
        />
      )}
    </div>
  )
}
