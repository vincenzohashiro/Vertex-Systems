import { useState } from 'react'
import RecordDialog, { type Field, type Values } from '../components/RecordDialog'
import { AddButton, Card, EditButton, EmptyNote, ErrorNote, SearchInput } from '../components/ui'
import type { Note } from '../data/types'
import { useNotes } from '../lib/crmCollections'
import { formatDate } from '../lib/format'
import { useMe } from '../lib/team'

const fields: Field[] = [
  { name: 'title', label: 'Title', required: true },
  { name: 'body', label: 'Note', type: 'textarea' },
  { name: 'relatedTo', label: 'Related to', placeholder: 'Lead, customer or project', half: true },
  { name: 'tags', label: 'Tags (separate with commas)', half: true },
]

const parseTags = (value: string) => [
  ...new Set(
    value
      .split(',')
      .map((tag) => tag.trim().replace(/^#/, ''))
      .filter(Boolean),
  ),
]

export default function Notes() {
  const { data: notes, loading, error, add, update, remove } = useNotes()
  const me = useMe()
  const [query, setQuery] = useState('')
  const [editing, setEditing] = useState<Note | 'new' | null>(null)
  const current = editing === 'new' ? null : editing

  const q = query.trim().toLowerCase()
  const visible = notes.filter((n) => `${n.title} ${n.body} ${n.relatedTo} ${n.tags.join(' ')}`.toLowerCase().includes(q))

  const save = (v: Values) => {
    const data = { title: v.title, body: v.body, relatedTo: v.relatedTo, tags: parseTags(v.tags) }
    return current
      ? update(current.id, data)
      : add({ ...data, author: me.name, createdAt: new Date().toISOString() })
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-3">
        <SearchInput label="Search notes" value={query} onChange={setQuery} />
        <AddButton onClick={() => setEditing('new')}>Add note</AddButton>
      </div>
      <ErrorNote>{error}</ErrorNote>
      {visible.length === 0 && (
        <EmptyNote loading={loading} error={error}>
          {q ? 'No notes match your search.' : 'No notes yet.'}
        </EmptyNote>
      )}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        {visible.map((n) => (
          <Card key={n.id}>
            <div className="flex items-start justify-between gap-3">
              <h2 className="text-sm font-semibold text-slate-800 dark:text-slate-200">{n.title}</h2>
              <EditButton label={n.title} onClick={() => setEditing(n)} />
            </div>
            <p className="mt-2 whitespace-pre-wrap break-words text-sm text-slate-600 dark:text-slate-400">{n.body}</p>
            <div className="mt-4 flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap gap-1.5">
                {n.tags.map((tag) => (
                  <span
                    key={tag}
                    className="rounded-full bg-slate-100 px-2 py-0.5 text-xs text-slate-500 dark:bg-slate-800 dark:text-slate-400"
                  >
                    #{tag}
                  </span>
                ))}
              </div>
              <p className="text-xs text-slate-400">
                {[n.relatedTo, n.author, formatDate(n.createdAt)].filter(Boolean).join(' · ')}
              </p>
            </div>
          </Card>
        ))}
      </div>

      {editing && (
        <RecordDialog
          title={current ? 'Edit note' : 'Add note'}
          fields={fields}
          initial={{
            title: current?.title ?? '',
            body: current?.body ?? '',
            relatedTo: current?.relatedTo ?? '',
            tags: current?.tags.join(', ') ?? '',
          }}
          onSave={save}
          onDelete={current ? () => remove(current.id) : undefined}
          onClose={() => setEditing(null)}
        />
      )}
    </div>
  )
}
