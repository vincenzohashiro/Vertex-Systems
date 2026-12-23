import { FileText, X } from 'lucide-react'
import { useEffect, useId, useRef, useState, type FormEvent } from 'react'
import type { Customer, Invoice, Payment } from '../data/types'
import { paymentMethods, type InvoiceView } from '../lib/billing'
import { errorMessage } from '../lib/errors'
import { currencies, formatMoney, today, type Currency } from '../lib/format'
import type { ParsedInvoice } from '../lib/invoicePdf'

const NEW = '__new'
export const colors = ['#2563eb', '#0284c7', '#059669', '#b45309', '#be185d', '#7c3aed']

const inputClass =
  'w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 placeholder:text-slate-400 focus:border-blue-400 focus:outline-none focus:ring-4 focus:ring-blue-500/10 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200'
const labelClass = 'mb-1 block text-xs font-medium text-slate-600 dark:text-slate-400'

export const simplify = (value: string) => value.toLowerCase().replace(/[^a-z0-9]/g, '')

/** The customer an invoice is billed to: same email first, then the same company or contact name. */
export function matchCustomer(parsed: ParsedInvoice, customers: Customer[]) {
  const email = parsed.billTo.email?.toLowerCase()
  const byEmail = email && customers.find((c) => c.email.toLowerCase() === email)
  if (byEmail) return { customer: byEmail, how: 'email' as const }
  const name = simplify(parsed.billTo.name ?? '')
  if (name.length >= 3) {
    const byName = customers.find((c) => [c.company, c.name].some((n) => n && simplify(n) === name))
    if (byName) return { customer: byName, how: 'name' as const }
    const partly = customers.find((c) => [c.company, c.name].some((n) => n && simplify(n).length >= 4 && (simplify(n).includes(name) || name.includes(simplify(n)))))
    if (partly) return { customer: partly, how: 'similar name' as const }
  }
  return null
}

export function itemsNote(parsed: ParsedInvoice) {
  const currency = parsed.currency ?? 'USD'
  const list = parsed.items.filter((i) => i.amount > 0).map((i) => `${i.description} ${formatMoney(i.amount, currency)}`).join(' · ')
  return list.length > 500 ? `${list.slice(0, 497)}...` : list
}

/**
 * Turns an invoice PDF into an invoice on the right customer. Everything read
 * from the file is shown for a check before anything is saved.
 */
export default function ImportInvoiceDialog({
  fileName,
  parsed,
  customers,
  invoices,
  defaultCurrency,
  addCustomer,
  addInvoice,
  addPayment,
  onDone,
  onClose,
}: {
  fileName: string
  parsed: ParsedInvoice
  customers: Customer[]
  invoices: InvoiceView[]
  defaultCurrency: Currency
  addCustomer: (data: Omit<Customer, 'id'> & { id: string }) => Promise<void>
  addInvoice: (data: Omit<Invoice, 'id'> & { id: string }) => Promise<void>
  addPayment: (data: Omit<Payment, 'id'>) => Promise<void>
  /** Called with the customer the invoice went to. */
  onDone: (customerId: string) => void
  onClose: () => void
}) {
  const ref = useRef<HTMLDialogElement>(null)
  const id = useId()
  const match = matchCustomer(parsed, customers)
  const [customerId, setCustomerId] = useState(match?.customer.id ?? (parsed.billTo.name ? NEW : ''))
  const [values, setValues] = useState({
    number: parsed.number ?? '',
    amount: parsed.total ? String(parsed.total) : '',
    currency: parsed.currency ?? match?.customer.currency ?? defaultCurrency,
    issuedOn: parsed.issuedOn ?? today(),
    dueOn: parsed.dueOn ?? parsed.issuedOn ?? today(),
    note: itemsNote(parsed),
    newName: parsed.billTo.name ?? '',
    newEmail: parsed.billTo.email ?? '',
  })
  const [paid, setPaid] = useState(false)
  const [paidOn, setPaidOn] = useState(today())
  const [method, setMethod] = useState(parsed.method && paymentMethods.includes(parsed.method) ? parsed.method : paymentMethods[0])
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const set = (key: keyof typeof values) => (value: string) => setValues((v) => ({ ...v, [key]: value }))

  useEffect(() => {
    const dialog = ref.current
    dialog?.showModal()
    return () => dialog?.close()
  }, [])

  const duplicate = values.number.trim() && invoices.find((i) => (i.number ?? '').toLowerCase() === values.number.trim().toLowerCase())
  const duplicateOf = duplicate && customers.find((c) => c.id === duplicate.customerId)
  const readNothing = !parsed.total && !parsed.number && !parsed.billTo.name

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    setError('')
    const amount = Number(values.amount)
    if (!customerId) return setError('Choose which customer this invoice is for.')
    if (customerId === NEW && !values.newName.trim()) return setError('Enter the new customer’s name.')
    if (!(amount > 0)) return setError('Enter the invoice total.')
    if (values.dueOn < values.issuedOn) return setError('The due date can’t be before the invoice date.')
    if (duplicate) return setError(`${duplicate.number} is already in the CRM${duplicateOf ? ` under ${duplicateOf.company || duplicateOf.name}` : ''}.`)
    if (paid && paidOn > today()) return setError('The payment date can’t be in the future.')

    setBusy(true)
    try {
      let target = customerId
      if (customerId === NEW) {
        target = crypto.randomUUID()
        const name = values.newName.trim()
        await addCustomer({
          id: target,
          name,
          company: name,
          email: values.newEmail.trim(),
          phone: '',
          plan: 'Starter',
          mrr: 0,
          currency: values.currency as Currency,
          since: values.issuedOn,
          health: 'Good',
          avatarColor: colors[Math.floor(Math.random() * colors.length)],
        })
      }
      const invoiceId = crypto.randomUUID()
      await addInvoice({
        id: invoiceId,
        customerId: target,
        amount,
        currency: values.currency as Currency,
        issuedOn: values.issuedOn,
        dueOn: values.dueOn,
        note: values.note.trim(),
        ...(values.number.trim() ? { number: values.number.trim() } : {}),
      })
      if (paid) await addPayment({ invoiceId, amount, paidOn, method, note: `Imported from ${fileName}`.slice(0, 500) })
      onDone(target)
    } catch (err) {
      setError(errorMessage(err))
      setBusy(false)
    }
  }

  const matchNote = match
    ? `Matched to ${match.customer.company || match.customer.name} by ${match.how}.`
    : parsed.billTo.name
      ? `No customer matches “${parsed.billTo.name}”. Pick one, or add them as a new customer.`
      : 'Couldn’t tell who this invoice is for. Pick the customer.'

  return (
    <dialog
      ref={ref}
      aria-label="Import invoice"
      onCancel={(e) => {
        e.preventDefault()
        onClose()
      }}
      className="mx-0 mb-0 mt-auto max-h-[92dvh] w-full max-w-none overflow-y-auto overscroll-contain rounded-t-2xl border border-slate-200 bg-white p-5 pb-[calc(1.25rem+env(safe-area-inset-bottom))] text-left shadow-xl backdrop:bg-slate-950/50 sm:m-auto sm:w-[calc(100%-2rem)] sm:max-w-lg sm:rounded-xl sm:p-6 dark:border-slate-800 dark:bg-slate-900"
    >
      <div className="mb-4 flex items-center justify-between">
        <h2 className="font-display text-base font-bold text-slate-900 dark:text-slate-100">Import invoice</h2>
        <button type="button" onClick={onClose} aria-label="Close" className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800">
          <X size={18} />
        </button>
      </div>

      <p className="mb-4 flex items-center gap-2 truncate rounded-lg bg-slate-50 px-3 py-2 text-xs text-slate-500 dark:bg-slate-800/50 dark:text-slate-400">
        <FileText size={14} className="shrink-0" />
        <span className="truncate">{fileName}</span>
      </p>

      {readNothing && (
        <p className="mb-4 rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-800 dark:bg-amber-500/10 dark:text-amber-300">
          Couldn’t read invoice details from this PDF (it may be a scanned image). Fill them in below.
        </p>
      )}

      <form onSubmit={submit} className="space-y-4">
        <div>
          <label htmlFor={`${id}-customer`} className={labelClass}>
            Customer
          </label>
          <select id={`${id}-customer`} value={customerId} onChange={(e) => setCustomerId(e.target.value)} className={inputClass}>
            <option value="">Choose a customer…</option>
            {customers.map((c) => (
              <option key={c.id} value={c.id}>
                {c.company ? `${c.company} (${c.name})` : c.name}
              </option>
            ))}
            <option value={NEW}>+ Add as a new customer</option>
          </select>
          <p className={`mt-1 text-xs ${match ? 'text-emerald-600 dark:text-emerald-400' : 'text-amber-700 dark:text-amber-300'}`}>{matchNote}</p>
        </div>

        {customerId === NEW && (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor={`${id}-newName`} className={labelClass}>
                New customer name
              </label>
              <input id={`${id}-newName`} value={values.newName} onChange={(e) => set('newName')(e.target.value)} maxLength={120} className={inputClass} />
            </div>
            <div>
              <label htmlFor={`${id}-newEmail`} className={labelClass}>
                Email
              </label>
              <input id={`${id}-newEmail`} type="email" value={values.newEmail} onChange={(e) => set('newEmail')(e.target.value)} className={inputClass} />
            </div>
          </div>
        )}

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor={`${id}-number`} className={labelClass}>
              Invoice number
            </label>
            <input id={`${id}-number`} value={values.number} onChange={(e) => set('number')(e.target.value)} maxLength={40} placeholder="Filled in if blank" className={inputClass} />
          </div>
          <div className="grid grid-cols-[1fr_6rem] gap-2">
            <div>
              <label htmlFor={`${id}-amount`} className={labelClass}>
                Total
              </label>
              <input id={`${id}-amount`} type="number" min={0} step="any" value={values.amount} onChange={(e) => set('amount')(e.target.value)} className={inputClass} />
            </div>
            <div>
              <label htmlFor={`${id}-currency`} className={labelClass}>
                Currency
              </label>
              <select id={`${id}-currency`} value={values.currency} onChange={(e) => set('currency')(e.target.value)} className={inputClass}>
                {currencies.map((c) => (
                  <option key={c.value} value={c.value}>
                    {c.value}
                  </option>
                ))}
              </select>
            </div>
          </div>
          <div>
            <label htmlFor={`${id}-issued`} className={labelClass}>
              Invoice date
            </label>
            <input id={`${id}-issued`} type="date" value={values.issuedOn} onChange={(e) => set('issuedOn')(e.target.value)} className={inputClass} />
          </div>
          <div>
            <label htmlFor={`${id}-due`} className={labelClass}>
              Due date
            </label>
            <input id={`${id}-due`} type="date" value={values.dueOn} onChange={(e) => set('dueOn')(e.target.value)} className={inputClass} />
          </div>
        </div>

        <div>
          <label htmlFor={`${id}-note`} className={labelClass}>
            Note
          </label>
          <textarea id={`${id}-note`} rows={2} value={values.note} onChange={(e) => set('note')(e.target.value)} maxLength={500} className={inputClass} />
        </div>

        {duplicate && (
          <p role="alert" className="rounded-lg bg-rose-50 px-3 py-2 text-sm text-rose-700 dark:bg-rose-500/10 dark:text-rose-300">
            {duplicate.number} is already in the CRM{duplicateOf ? ` under ${duplicateOf.company || duplicateOf.name}` : ''}. It won’t be added twice.
          </p>
        )}

        <div className="rounded-lg border border-slate-200 p-3 dark:border-slate-800">
          <label className="flex items-center gap-2 text-sm font-medium text-slate-700 dark:text-slate-300">
            <input type="checkbox" checked={paid} onChange={(e) => setPaid(e.target.checked)} className="h-4 w-4 rounded border-slate-300 accent-emerald-600" />
            Already paid in full
          </label>
          {paid && (
            <div className="mt-3 grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor={`${id}-paidOn`} className={labelClass}>
                  Received on
                </label>
                <input id={`${id}-paidOn`} type="date" value={paidOn} max={today()} onChange={(e) => setPaidOn(e.target.value)} className={inputClass} />
              </div>
              <div>
                <label htmlFor={`${id}-method`} className={labelClass}>
                  Paid by
                </label>
                <select id={`${id}-method`} value={method} onChange={(e) => setMethod(e.target.value)} className={inputClass}>
                  {paymentMethods.map((m) => (
                    <option key={m}>{m}</option>
                  ))}
                </select>
              </div>
            </div>
          )}
          {!paid && <p className="mt-1 text-xs text-slate-400">Leave unticked if it hasn’t been paid yet, or was paid only in part. Record payments later from Billing.</p>}
        </div>

        {error && (
          <p role="alert" className="text-sm text-rose-600 dark:text-rose-400">
            {error}
          </p>
        )}

        <div className="flex items-center justify-end gap-2">
          <button type="button" onClick={onClose} className="rounded-lg px-4 py-2 text-sm font-medium text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800">
            Cancel
          </button>
          <button
            type="submit"
            disabled={busy || !!duplicate}
            className="flex-1 rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-medium text-white transition-colors hover:bg-blue-500 disabled:opacity-60 sm:flex-none sm:py-2"
          >
            {busy ? 'Saving...' : paid ? 'Add invoice as paid' : 'Add invoice'}
          </button>
        </div>
      </form>
    </dialog>
  )
}
