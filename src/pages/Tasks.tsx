import { useState } from 'react'
import RecordDialog, { type Field, type Values } from '../components/RecordDialog'
import { AddButton, Badge, Card, EditButton, EmptyNote, ErrorNote } from '../components/ui'
import type { Task, TaskPriority } from '../data/types'
import { useTasks } from '../lib/crmCollections'
import { errorMessage } from '../lib/errors'
import { formatDate, today } from '../lib/format'
import { useMe, useTeamNames } from '../lib/team'

export default function Tasks() {
  const { data: tasks, loading, error, add, update, remove } = useTasks()
  const me = useMe()
  const team = useTeamNames()
  const [mineOnly, setMineOnly] = useState(false)
  const [editing, setEditing] = useState<Task | 'new' | null>(null)
  const [saveError, setSaveError] = useState('')

  const visible = mineOnly ? tasks.filter((t) => t.assignee === me.name) : tasks
  const open = visible.filter((t) => !t.done)
  const done = visible.filter((t) => t.done)
  const current = editing === 'new' ? null : editing

  const assignees = [...new Set([...team, me.name, current?.assignee ?? ''])].filter(Boolean)
  const fields: Field[] = [
    { name: 'title', label: 'Task', required: true },
    { name: 'relatedTo', label: 'Related to', placeholder: 'Lead, customer or project' },
    {
      name: 'assignee',
      label: 'Assigned to',
      type: 'select',
      half: true,
      options: [{ value: '', label: 'Unassigned' }, ...assignees],
    },
    { name: 'priority', label: 'Priority', type: 'select', half: true, options: ['Low', 'Medium', 'High'] },
    { name: 'dueDate', label: 'Due date', type: 'date', half: true },
  ]

  const save = (v: Values) => {
    const data = {
      title: v.title,
      relatedTo: v.relatedTo,
      assignee: v.assignee,
      priority: v.priority as TaskPriority,
      dueDate: v.dueDate || undefined,
    }
    return current ? update(current.id, data) : add({ ...data, done: false })
  }

  const toggle = (task: Task) => {
    setSaveError('')
    update(task.id, { done: !task.done }).catch((e: unknown) => setSaveError(errorMessage(e)))
  }

  const row = (t: Task) => {
    const overdue = !t.done && t.dueDate && t.dueDate < today()
    return (
      <li key={t.id} className={`flex items-center justify-between gap-3 py-3 first:pt-0 ${t.done ? 'opacity-60' : ''}`}>
        <label className="flex min-w-0 cursor-pointer items-center gap-3">
          <input
            type="checkbox"
            checked={t.done}
            onChange={() => toggle(t)}
            className="h-4 w-4 shrink-0 rounded border-slate-300 text-blue-600 focus:ring-blue-500"
          />
          <span className="min-w-0">
            <span className={`block text-sm font-medium text-slate-800 dark:text-slate-200 ${t.done ? 'line-through' : ''}`}>
              {t.title}
            </span>
            <span className="block text-xs text-slate-500 dark:text-slate-400">
              {[t.relatedTo, t.assignee || 'Unassigned'].filter(Boolean).join(' · ')}
            </span>
            <span className={`block text-xs ${overdue ? 'font-medium text-rose-600 dark:text-rose-400' : 'text-slate-400'}`}>
              {t.dueDate ? `${overdue ? 'Overdue' : 'Due'} ${formatDate(t.dueDate)}` : 'No due date'}
            </span>
          </span>
        </label>
        <div className="flex shrink-0 items-center gap-2">
          <Badge>{t.priority}</Badge>
          <EditButton label={t.title} onClick={() => setEditing(t)} />
        </div>
      </li>
    )
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-3">
        <label className="flex items-center gap-2 text-sm text-slate-600 dark:text-slate-300">
          <input type="checkbox" checked={mineOnly} onChange={(e) => setMineOnly(e.target.checked)} className="h-4 w-4" />
          Only my tasks
        </label>
        <AddButton onClick={() => setEditing('new')}>Add task</AddButton>
      </div>
      <ErrorNote>{error || saveError}</ErrorNote>

      <Card>
        <h2 className="mb-3 text-sm font-semibold text-slate-900 dark:text-slate-100">Open ({open.length})</h2>
        <ul className="divide-y divide-slate-100 dark:divide-slate-800">{open.map(row)}</ul>
        {open.length === 0 && (
          <EmptyNote loading={loading} error={error}>
            No open tasks.
          </EmptyNote>
        )}
      </Card>

      {done.length > 0 && (
        <Card>
          <h2 className="mb-3 text-sm font-semibold text-slate-900 dark:text-slate-100">Completed ({done.length})</h2>
          <ul className="divide-y divide-slate-100 dark:divide-slate-800">{done.map(row)}</ul>
        </Card>
      )}

      {editing && (
        <RecordDialog
          title={current ? 'Edit task' : 'Add task'}
          fields={fields}
          initial={{
            title: current?.title ?? '',
            relatedTo: current?.relatedTo ?? '',
            assignee: current?.assignee ?? me.name,
            priority: current?.priority ?? 'Medium',
            dueDate: current?.dueDate ?? '',
          }}
          onSave={save}
          onDelete={current ? () => remove(current.id) : undefined}
          onClose={() => setEditing(null)}
        />
      )}
    </div>
  )
}
