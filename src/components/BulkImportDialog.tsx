import { Check, X } from 'lucide-react'
import { useEffect, useId, useRef, useState } from 'react'
import type { Customer, Invoice, Payment } from '../data/types'
import { paymentMethods, type InvoiceView } from '../lib/billing'
import { errorMessage } from '../lib/errors'
import { currencies, formatDate, today, type Currency } from '../lib/format'
import type { ParsedInvoice } from '../lib/invoicePdf'
import { colors, itemsNote, matchCustomer, simplify } from './ImportInvoiceDialog'

const NEW = '__new'

export interface ReadFile {
  fileName: string
  parsed?: ParsedInvoice
  /** Set when the file couldn't be opened at all. */
  failed?: string
}

interface Row {
  key: string
  fileName: string
  parsed?: ParsedInvoice
  failed?: string
  include: boolean
  customerId: string
  newName: string
  newEmail: string
  number: string
  amount: string
  currency: Currency
  issuedOn: string
  dueOn: string
  note: string
  paid: boolean
  result?: { ok: true } | { ok: false; message: string }
}

const inputClass =
  'w-full min-w-0 rounded-md border border-slate-200 bg-white px-2 py-1.5 text-xs text-slate-700 focus:border-blue-400 focus:outline-none focus:ring-2 focus:ring-blue-500/10 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200'

/**
 * Several invoice PDFs at once: one row each, checked in a table, imported
 * together. Rows that can't go in (duplicate number, no customer, no total)
 * say why and are left out until fixed.
 */
export default function BulkImportDialog({
  files,
  customers,
  invoices,
  defaultCurrency,
  addCustomer,
  addInvoice,
  addPayment,
  onClose,
}: {
  files: ReadFile[]
  customers: Customer[]
  invoices: InvoiceView[]
  defaultCurrency: Currency
  addCustomer: (data: Omit<Customer, 'id'> & { id: string }) => Promise<void>
  addInvoice: (data: Omit<Invoice, 'id'> & { id: string }) => Promise<void>
  addPayment: (data: Omit<Payment, 'id'>) => Promise<void>
  onClose: () => void
}) {
  const ref = useRef<HTMLDialogElement>(null)
  const id = useId()
  const [rows, setRows] = useState<Row[]>(() =>
    files.map((f, i) => {
      const p = f.parsed
      const match = p ? matchCustomer(p, customers) : null
      return {
        key: `${i}-${f.fileName}`,
        fileName: f.fileName,
        parsed: p,
        failed: f.failed,
        include: !f.failed,
        customerId: match?.customer.id ?? (p?.billTo.name ? NEW : ''),
        newName: p?.billTo.name ?? '',
        newEmail: p?.billTo.email ?? '',
        number: p?.number ?? '',
        amount: p?.total ? String(p.total) : '',
        currency: p?.currency ?? match?.customer.currency ?? defaultCurrency,
        issuedOn: p?.issuedOn ?? today(),
        dueOn: p?.dueOn ?? p?.issuedOn ?? today(),
        note: p ? itemsNote(p) : '',
        paid: false,
      }
    }),
  )
  const [paidOn, setPaidOn] = useState(today())
  const [method, setMethod] = useState(() => files.find((f) => f.parsed?.method)?.parsed?.method ?? paymentMethods[0])
  const [busy, setBusy] = useState(false)
  const [progress, setProgress] = useState('')
  const [finished, setFinished] = useState(false)

  useEffect(() => {
    const dialog = ref.current
    dialog?.showModal()
    return () => dialog?.close()
  }, [])

  const patch = (key: string, change: Partial<Row>) => setRows((all) => all.map((r) => (r.key === key ? { ...r, ...change } : r)))

  /** Why a row can't be imported as it stands, or null when it's ready. */
  const problem = (row: Row): string | null => {
    if (row.failed) return row.failed
    if (!row.customerId) return 'Choose the customer'
    if (row.customerId === NEW && !row.newName.trim()) return 'Enter the new customer’s name'
    if (!(Number(row.amount) > 0)) return 'Enter the total'
    if (row.dueOn < row.issuedOn) return 'Due date is before the invoice date'
    const number = row.number.trim().toLowerCase()
    if (number) {
      const existing = invoices.find((i) => (i.number ?? '').toLowerCase() === number)
      if (existing) {
        const owner = customers.find((c) => c.id === existing.customerId)
        return `Already in the CRM${owner ? ` (${owner.company || owner.name})` : ''}`
      }
      const first = rows.find((r) => r.include && r.number.trim().toLowerCase() === number)
      if (first && first.key !== row.key) return 'Same number as another file above'
    }
    return null
  }

  const pending = rows.filter((r) => !r.result?.ok)
  const ready = pending.filter((r) => r.include && !problem(r))
  const paidCount = ready.filter((r) => r.paid).length
  const done = rows.filter((r) => r.result?.ok).length

  const importAll = async () => {
    if (paidCount && paidOn > today()) return setProgress('The payment date can’t be in the future.')
    setBusy(true)
    // A new client billed on several invoices is added once.
    const created = new Map<string, string>()
    let n = 0
    for (const row of ready) {
      n += 1
      setProgress(`Importing ${n} of ${ready.length}…`)
      try {
        let customerId = row.customerId
        if (customerId === NEW) {
          const name = row.newName.trim()
          const key = row.newEmail.trim().toLowerCase() || simplify(name)
          const email = row.newEmail.trim().toLowerCase()
          const existing = customers.find((c) => (email && c.email.toLowerCase() === email) || simplify(c.company || c.name) === simplify(name))
          customerId = created.get(key) ?? existing?.id ?? ''
          if (!customerId) {
            customerId = crypto.randomUUID()
            await addCustomer({
              id: customerId,
              name,
              company: name,
              email: row.newEmail.trim(),
              phone: '',
              plan: 'Starter',
              mrr: 0,
              currency: row.currency,
              since: row.issuedOn,
              health: 'Good',
              avatarColor: colors[Math.floor(Math.random() * colors.length)],
            })
            created.set(key, customerId)
          }
        }
        const invoiceId = crypto.randomUUID()
        const amount = Number(row.amount)
        await addInvoice({
          id: invoiceId,
          customerId,
          amount,
          currency: row.currency,
          issuedOn: row.issuedOn,
          dueOn: row.dueOn,
          note: row.note.trim(),
          ...(row.number.trim() ? { number: row.number.trim() } : {}),
        })
        if (row.paid) await addPayment({ invoiceId, amount, paidOn, method, note: `Imported from ${row.fileName}`.slice(0, 500) })
        patch(row.key, { result: { ok: true } })
      } catch (err) {
        patch(row.key, { result: { ok: false, message: errorMessage(err) } })
      }
    }
    setBusy(false)
    setFinished(true)
    setProgress('')
  }

  const failedCount = rows.filter((r) => r.result && !r.result.ok).length
  const skipped = rows.length - done - failedCount

  return (
    <dialog
      ref={ref}
      aria-label="Import invoices"
      onCancel={(e) => {
        e.preventDefault()
        if (!busy) onClose()
      }}
      className="mx-0 mb-0 mt-auto max-h-[92dvh] w-full max-w-none overflow-y-auto overscroll-contain rounded-t-2xl border border-slate-200 bg-white p-5 pb-[calc(1.25rem+env(safe-area-inset-bottom))] text-left shadow-xl backdrop:bg-slate-950/50 sm:m-auto sm:w-[calc(100%-2rem)] sm:max-w-5xl sm:rounded-xl sm:p-6 dark:border-slate-800 dark:bg-slate-900"
    >
      <div className="mb-4 flex items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-base font-bold text-slate-900 dark:text-slate-100">Import {rows.length} invoices</h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">Check each row. Rows marked in amber need a fix first, or untick them to skip.</p>
        </div>
        <button type="button" onClick={onClose} disabled={busy} aria-label="Close" className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 disabled:opacity-40 dark:hover:bg-slate-800">
          <X size={18} />
        </button>
      </div>

      <ul className="space-y-2">
        {rows.map((row) => {
          const issue = row.result?.ok ? null : problem(row)
          const imported = row.result?.ok
          const error = row.result && !row.result.ok ? row.result.message : null
          const locked = busy || imported || !!row.failed
          return (
            <li
              key={row.key}
              className={`rounded-lg border p-3 ${
                imported
                  ? 'border-emerald-200 bg-emerald-50/50 dark:border-emerald-500/20 dark:bg-emerald-500/5'
                  : error || (row.include && issue)
                    ? 'border-amber-200 bg-amber-50/40 dark:border-amber-500/20 dark:bg-amber-500/5'
                    : 'border-slate-200 dark:border-slate-800'
              } ${!row.include && !imported ? 'opacity-60' : ''}`}
            >
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                {imported ? (
                  <span className="flex h-4 w-4 items-center justify-center rounded-full bg-emerald-500 text-white" aria-label="Imported">
                    <Check size={11} strokeWidth={3} />
                  </span>
                ) : (
                  <input
                    type="checkbox"
                    checked={row.include}
                    disabled={locked}
                    onChange={(e) => patch(row.key, { include: e.target.checked })}
                    aria-label={`Import ${row.fileName}`}
                    className="h-4 w-4 rounded border-slate-300 accent-blue-600"
                  />
                )}
                <span className="min-w-0 flex-1 truncate text-sm font-medium text-slate-800 dark:text-slate-200">{row.fileName}</span>
                <span
                  className={`text-xs font-medium ${
                    imported ? 'text-emerald-600 dark:text-emerald-400' : row.failed || error || issue ? 'text-amber-700 dark:text-amber-300' : 'text-slate-400'
                  }`}
                >
                  {imported ? (row.paid ? 'Imported · paid' : 'Imported') : (row.failed ?? error ?? (row.include ? (issue ?? 'Ready') : 'Skipped'))}
                </span>
              </div>

              {!row.failed && (
                <div className="mt-2 grid grid-cols-[minmax(0,1fr)_minmax(0,1.45fr)] gap-2 sm:grid-cols-[minmax(0,2.2fr)_minmax(0,1fr)_minmax(0,1.3fr)_minmax(0,1.4fr)_auto]">
                  <div className="col-span-2 sm:col-span-1">
                    <label htmlFor={`${id}-${row.key}-c`} className="sr-only">
                      Customer for {row.fileName}
                    </label>
                    <select
                      id={`${id}-${row.key}-c`}
                      value={row.customerId}
                      disabled={locked}
                      onChange={(e) => patch(row.key, { customerId: e.target.value })}
                      className={inputClass}
                    >
                      <option value="">Choose a customer…</option>
                      {customers.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.company || c.name}
                        </option>
                      ))}
                      <option value={NEW}>{row.newName ? `+ New customer: ${row.newName}` : '+ New customer'}</option>
                    </select>
                    {row.customerId === NEW && !row.newName && (
                      <input
                        value={row.newName}
                        disabled={locked}
                        onChange={(e) => patch(row.key, { newName: e.target.value })}
                        placeholder="New customer name"
                        aria-label={`New customer name for ${row.fileName}`}
                        className={`${inputClass} mt-1`}
                      />
                    )}
                  </div>
                  <input
                    value={row.number}
                    disabled={locked}
                    onChange={(e) => patch(row.key, { number: e.target.value })}
                    placeholder="Number"
                    maxLength={40}
                    aria-label={`Invoice number for ${row.fileName}`}
                    className={inputClass}
                  />
                  <div className="flex gap-1">
                    <input
                      type="number"
                      min={0}
                      step="any"
                      value={row.amount}
                      disabled={locked}
                      onChange={(e) => patch(row.key, { amount: e.target.value })}
                      placeholder="Total"
                      aria-label={`Total for ${row.fileName}`}
                      className={`${inputClass} flex-1`}
                    />
                    <select
                      value={row.currency}
                      disabled={locked}
                      onChange={(e) => patch(row.key, { currency: e.target.value as Currency })}
                      aria-label={`Currency for ${row.fileName}`}
                      className={`${inputClass.replace('w-full', '')} w-[5.25rem] shrink-0`}
                    >
                      {currencies.map((c) => (
                        <option key={c.value}>{c.value}</option>
                      ))}
                    </select>
                  </div>
                  <p className="self-center truncate text-xs text-slate-500 dark:text-slate-400" title={`Sent ${formatDate(row.issuedOn)}, due ${formatDate(row.dueOn)}`}>
                    Due {formatDate(row.dueOn).replace(/^\w+, /, '')}
                  </p>
                  <label className="flex items-center gap-1.5 self-center text-xs font-medium text-slate-600 dark:text-slate-300">
                    <input
                      type="checkbox"
                      checked={row.paid}
                      disabled={locked}
                      onChange={(e) => patch(row.key, { paid: e.target.checked })}
                      className="h-3.5 w-3.5 rounded border-slate-300 accent-emerald-600"
                    />
                    Paid
                  </label>
                </div>
              )}
            </li>
          )
        })}
      </ul>

      {!finished && paidCount > 0 && (
        <div className="mt-4 grid grid-cols-1 gap-3 rounded-lg border border-slate-200 p-3 sm:grid-cols-[auto_1fr_1fr] sm:items-end dark:border-slate-800">
          <p className="text-xs text-slate-600 sm:pb-2 dark:text-slate-300">
            {paidCount} marked paid in full:
          </p>
          <div>
            <label htmlFor={`${id}-paidOn`} className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-400">
              Received on
            </label>
            <input id={`${id}-paidOn`} type="date" value={paidOn} max={today()} disabled={busy} onChange={(e) => setPaidOn(e.target.value)} className={inputClass} />
          </div>
          <div>
            <label htmlFor={`${id}-method`} className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-400">
              Paid by
            </label>
            <select id={`${id}-method`} value={method} disabled={busy} onChange={(e) => setMethod(e.target.value)} className={inputClass}>
              {paymentMethods.map((m) => (
                <option key={m}>{m}</option>
              ))}
            </select>
          </div>
        </div>
      )}

      <div className="mt-5 flex flex-wrap items-center justify-end gap-3">
        <p role="status" className="mr-auto text-sm text-slate-500 dark:text-slate-400">
          {progress ||
            (finished
              ? `Imported ${done} of ${rows.length}.${failedCount ? ` ${failedCount} failed (see above).` : ''}${skipped ? ` ${skipped} skipped.` : ''}`
              : `${ready.length} ready to import${paidCount ? `, ${paidCount} as paid` : ''}.`)}
        </p>
        <button type="button" onClick={onClose} disabled={busy} className="rounded-lg px-4 py-2 text-sm font-medium text-slate-600 hover:bg-slate-100 disabled:opacity-60 dark:text-slate-300 dark:hover:bg-slate-800">
          {finished ? 'Close' : 'Cancel'}
        </button>
        {(!finished || ready.length > 0) && (
          <button
            type="button"
            onClick={() => void importAll()}
            disabled={busy || ready.length === 0}
            className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-500 disabled:opacity-60"
          >
            {busy ? 'Importing…' : finished ? `Import ${ready.length} more` : `Import ${ready.length} ${ready.length === 1 ? 'invoice' : 'invoices'}`}
          </button>
        )}
      </div>
    </dialog>
  )
}
