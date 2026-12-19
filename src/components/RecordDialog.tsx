import { X } from 'lucide-react'
import { useEffect, useId, useRef, useState, type FormEvent } from 'react'
import { errorMessage } from '../lib/errors'

export type Values = Record<string, string>

export interface Field {
  name: string
  label: string
  type?: 'text' | 'email' | 'tel' | 'number' | 'date' | 'time' | 'datetime-local' | 'textarea' | 'select'
  options?: (string | { value: string; label: string })[]
  required?: boolean
  min?: number
  max?: number
  maxLength?: number
  placeholder?: string
  /** Half-width on larger screens. */
  half?: boolean
}

const inputClass =
  'w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 placeholder:text-slate-400 focus:border-blue-400 focus:outline-none focus:ring-4 focus:ring-blue-500/10 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200'

interface RecordFormProps {
  fields: Field[]
  initial: Values
  submitLabel: string
  /** Throw to keep the form open and show the message. Values arrive trimmed. */
  onSave: (values: Values) => Promise<void>
  onCancel?: () => void
  onDelete?: () => Promise<void>
}

export function RecordForm({ fields, initial, submitLabel, onSave, onCancel, onDelete }: RecordFormProps) {
  const id = useId()
  const [values, setValues] = useState(initial)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  const run = async (action: () => Promise<void>) => {
    setBusy(true)
    setError('')
    try {
      await action()
    } catch (err) {
      setError(errorMessage(err))
    } finally {
      setBusy(false)
    }
  }

  const submit = (e: FormEvent) => {
    e.preventDefault()
    const trimmed = Object.fromEntries(Object.entries(values).map(([key, value]) => [key, value.trim()]))
    const blank = fields.find((field) => field.required && !trimmed[field.name])
    if (blank) {
      setError(`${blank.label} is required.`)
      return
    }
    void run(() => onSave(trimmed))
  }

  return (
    <form onSubmit={submit} className="space-y-5">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        {fields.map((field) => {
          const props = {
            id: `${id}-${field.name}`,
            value: values[field.name] ?? '',
            required: field.required,
            className: inputClass,
          }
          const set = (value: string) => setValues((current) => ({ ...current, [field.name]: value }))
          return (
            <div key={field.name} className={field.half ? '' : 'sm:col-span-2'}>
              <label htmlFor={props.id} className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-400">
                {field.label}
              </label>
              {field.type === 'textarea' ? (
                <textarea {...props} rows={4} onChange={(e) => set(e.target.value)} />
              ) : field.type === 'select' ? (
                <select {...props} onChange={(e) => set(e.target.value)}>
                  {field.options?.map((option) => {
                    const { value, label } = typeof option === 'string' ? { value: option, label: option } : option
                    return (
                      <option key={value} value={value}>
                        {label}
                      </option>
                    )
                  })}
                </select>
              ) : (
                <input
                  {...props}
                  type={field.type ?? 'text'}
                  placeholder={field.placeholder}
                  min={field.min}
                  max={field.max}
                  maxLength={field.maxLength}
                  step={field.type === 'number' ? 'any' : undefined}
                  onChange={(e) => set(e.target.value)}
                />
              )}
            </div>
          )
        })}
      </div>

      {error && (
        <p role="alert" className="text-sm text-rose-600 dark:text-rose-400">
          {error}
        </p>
      )}

      <div className="flex items-center justify-end gap-2">
        {onDelete && (
          <button
            type="button"
            disabled={busy}
            onClick={() => {
              if (window.confirm("Delete this? It can't be undone.")) void run(onDelete)
            }}
            className="mr-auto rounded-lg px-3 py-2 text-sm font-medium text-rose-600 hover:bg-rose-50 disabled:opacity-60 dark:text-rose-400 dark:hover:bg-rose-500/10"
          >
            Delete
          </button>
        )}
        {onCancel && (
          <button
            type="button"
            onClick={onCancel}
            className="rounded-lg px-4 py-2 text-sm font-medium text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
          >
            Cancel
          </button>
        )}
        <button
          type="submit"
          disabled={busy}
          className="flex-1 rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-medium text-white transition-colors hover:bg-blue-500 active:scale-[0.98] disabled:opacity-60 sm:flex-none sm:py-2"
        >
          {busy ? 'Saving...' : submitLabel}
        </button>
      </div>
    </form>
  )
}

interface RecordDialogProps extends Omit<RecordFormProps, 'onCancel' | 'submitLabel'> {
  title: string
  submitLabel?: string
  onClose: () => void
}

/** A modal RecordForm. Mount it to open it; it closes itself after a successful save or delete. */
export default function RecordDialog({ title, submitLabel = 'Save', onClose, onSave, onDelete, ...form }: RecordDialogProps) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const dialog = ref.current
    dialog?.showModal()
    return () => dialog?.close()
  }, [])

  return (
    <dialog
      ref={ref}
      aria-label={title}
      onCancel={(e) => {
        e.preventDefault()
        onClose()
      }}
      className="mx-0 mb-0 mt-auto max-h-[92dvh] w-full max-w-none overflow-y-auto overscroll-contain rounded-t-2xl border border-slate-200 bg-white p-5 pb-[calc(1.25rem+env(safe-area-inset-bottom))] text-left shadow-xl backdrop:bg-slate-950/50 sm:m-auto sm:w-[calc(100%-2rem)] sm:rounded-xl sm:p-6 dark:border-slate-800 dark:bg-slate-900 sm:max-w-lg"
    >
      <div className="mb-5 flex items-center justify-between">
        <h2 className="font-display text-base font-bold text-slate-900 dark:text-slate-100">{title}</h2>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close"
          className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
        >
          <X size={18} />
        </button>
      </div>
      <RecordForm
        {...form}
        submitLabel={submitLabel}
        onCancel={onClose}
        onSave={async (values) => {
          await onSave(values)
          onClose()
        }}
        onDelete={
          onDelete &&
          (async () => {
            await onDelete()
            onClose()
          })
        }
      />
    </dialog>
  )
}
