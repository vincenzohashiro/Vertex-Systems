import { ArrowLeft, Plus, Trash2, X } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import type { Customer, Invoice, Payment } from '../data/types'
import { addDays, DAYS_TO_PAY, daysLate, paymentMethods, type InvoiceView } from '../lib/billing'
import { errorMessage } from '../lib/errors'
import { currencies, formatDate, formatMoney, today, useDefaultCurrency, type Currency } from '../lib/format'
import { useMe } from '../lib/team'
import { RecordForm, type Values } from './RecordDialog'
import { Badge } from './ui'

type Collection<T> = {
  add: (data: Omit<T, 'id'>) => Promise<void>
  update: (id: string, patch: Partial<Omit<T, 'id'>>) => Promise<void>
  remove: (id: string) => Promise<void>
}

type Screen = { kind: 'list' } | { kind: 'invoice'; invoice?: InvoiceView } | { kind: 'payment'; invoice: InvoiceView }

/**
 * One customer's invoices and the payments made against them. Customers pay
 * late and in parts, so each invoice shows what was paid and what is left.
 */
export default function BillingDialog({
  customer,
  invoices,
  invoiceStore,
  paymentStore,
  onClose,
}: {
  customer: Customer
  invoices: InvoiceView[]
  invoiceStore: Collection<Invoice>
  paymentStore: Collection<Payment>
  onClose: () => void
}) {
  const ref = useRef<HTMLDialogElement>(null)
  const [screen, setScreen] = useState<Screen>({ kind: 'list' })
  const [error, setError] = useState('')
  const me = useMe()
  const defaultCurrency = useDefaultCurrency()
  const name = customer.company || customer.name

  useEffect(() => {
    const dialog = ref.current
    dialog?.showModal()
    return () => dialog?.close()
  }, [])

  // Keep an open form pointed at the latest copy of its invoice (realtime updates).
  const fresh = (inv: InvoiceView) => invoices.find((i) => i.id === inv.id) ?? inv

  const owed = (currency: Currency) => invoices.filter((i) => i.currency === currency).reduce((s, i) => s + i.balance, 0)
  const owedParts = currencies.map((c) => c.value).filter((c) => owed(c) > 0)
  const overdue = invoices.filter((i) => i.status === 'Overdue').length

  const removePayment = async (id: string) => {
    if (!window.confirm('Remove this payment? The invoice will show it as owed again.')) return
    setError('')
    try {
      await paymentStore.remove(id)
    } catch (err) {
      setError(errorMessage(err))
    }
  }

  const title =
    screen.kind === 'list' ? `Billing · ${name}` : screen.kind === 'payment' ? `Record payment · ${screen.invoice.number ?? 'invoice'}` : screen.invoice ? `Edit ${screen.invoice.number ?? 'invoice'}` : 'New invoice'

  return (
    <dialog
      ref={ref}
      aria-label={title}
      onCancel={(e) => {
        e.preventDefault()
        if (screen.kind === 'list') onClose()
        else setScreen({ kind: 'list' })
      }}
      className="mx-0 mb-0 mt-auto max-h-[92dvh] w-full max-w-none overflow-y-auto overscroll-contain rounded-t-2xl border border-slate-200 bg-white p-5 pb-[calc(1.25rem+env(safe-area-inset-bottom))] text-left shadow-xl backdrop:bg-slate-950/50 sm:m-auto sm:w-[calc(100%-2rem)] sm:max-w-xl sm:rounded-xl sm:p-6 dark:border-slate-800 dark:bg-slate-900"
    >
      <div className="mb-5 flex items-center gap-2">
        {screen.kind !== 'list' && (
          <button
            type="button"
            onClick={() => setScreen({ kind: 'list' })}
            aria-label="Back to invoices"
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <ArrowLeft size={18} />
          </button>
        )}
        <h2 className="min-w-0 flex-1 truncate font-display text-base font-bold text-slate-900 dark:text-slate-100">{title}</h2>
        <button type="button" onClick={onClose} aria-label="Close" className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800">
          <X size={18} />
        </button>
      </div>

      {screen.kind === 'list' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg bg-slate-50 px-4 py-3 dark:bg-slate-800/50">
            <div>
              <p className="text-xs text-slate-500 dark:text-slate-400">Still owed</p>
              <p className={`text-lg font-semibold tabular-nums ${owedParts.length ? (overdue ? 'text-rose-600 dark:text-rose-400' : 'text-slate-900 dark:text-slate-100') : 'text-emerald-600 dark:text-emerald-400'}`}>
                {owedParts.length ? owedParts.map((c) => formatMoney(owed(c), c)).join(' + ') : 'Paid up'}
              </p>
              {overdue > 0 && <p className="text-xs text-rose-600 dark:text-rose-400">{overdue} overdue</p>}
            </div>
            <button
              type="button"
              onClick={() => setScreen({ kind: 'invoice' })}
              className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-3.5 py-2 text-sm font-medium text-white hover:bg-blue-500"
            >
              <Plus size={15} />
              New invoice
            </button>
          </div>

          {error && (
            <p role="alert" className="text-sm text-rose-600 dark:text-rose-400">
              {error}
            </p>
          )}

          {invoices.length === 0 ? (
            <p className="py-6 text-center text-sm text-slate-400">
              No invoices yet. Add one each time you bill {name}, then record payments as they come in.
            </p>
          ) : (
            <ul className="space-y-3">
              {invoices.map((inv) => {
                const late = inv.status === 'Overdue' ? daysLate(inv.dueOn) : 0
                const share = Math.min(100, (inv.paid / inv.amount) * 100)
                return (
                  <li key={inv.id} className="rounded-lg border border-slate-200 p-4 dark:border-slate-800">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <p className="flex flex-wrap items-center gap-2 text-sm font-semibold text-slate-800 dark:text-slate-200">
                          {inv.number ?? 'Invoice'} <Badge>{inv.status}</Badge>
                        </p>
                        <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                          Sent {formatDate(inv.issuedOn)} · {inv.status === 'Paid' ? 'was due' : 'due'} {formatDate(inv.dueOn)}
                          {late > 0 && <span className="text-rose-600 dark:text-rose-400"> · {late} {late === 1 ? 'day' : 'days'} late</span>}
                        </p>
                        {inv.note && <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">{inv.note}</p>}
                      </div>
                      <p className="shrink-0 text-right text-sm font-semibold tabular-nums text-slate-800 dark:text-slate-200">
                        {formatMoney(inv.amount, inv.currency)}
                      </p>
                    </div>

                    <div className="mt-3">
                      <div className="h-1.5 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800" aria-hidden="true">
                        <div className={`h-full rounded-full ${inv.status === 'Paid' ? 'bg-emerald-500' : 'bg-blue-500'}`} style={{ width: `${share}%` }} />
                      </div>
                      <p className="mt-1.5 text-xs tabular-nums text-slate-500 dark:text-slate-400">
                        Paid {formatMoney(inv.paid, inv.currency)} of {formatMoney(inv.amount, inv.currency)}
                        {inv.balance > 0 && <> · <span className="font-medium text-slate-700 dark:text-slate-300">{formatMoney(inv.balance, inv.currency)} left</span></>}
                      </p>
                    </div>

                    {inv.payments.length > 0 && (
                      <ul className="mt-3 divide-y divide-slate-100 border-t border-slate-100 text-xs dark:divide-slate-800 dark:border-slate-800">
                        {inv.payments.map((p) => {
                          const canRemove = me.isAdmin || (p.recordedBy ? p.recordedBy === me.id : false)
                          return (
                            <li key={p.id} className="flex items-center justify-between gap-3 py-2">
                              <span className="min-w-0 text-slate-500 dark:text-slate-400">
                                <span className="font-medium tabular-nums text-emerald-600 dark:text-emerald-400">{formatMoney(Number(p.amount), inv.currency)}</span>
                                {' · '}
                                {formatDate(p.paidOn)}
                                {p.method && ` · ${p.method}`}
                                {p.recordedByName && ` · recorded by ${p.recordedByName.split(' ')[0]}`}
                                {p.note && <span className="block text-slate-400">{p.note}</span>}
                              </span>
                              {canRemove && (
                                <button
                                  type="button"
                                  onClick={() => void removePayment(p.id)}
                                  aria-label={`Remove ${formatMoney(Number(p.amount), inv.currency)} payment`}
                                  title="Remove payment"
                                  className="shrink-0 rounded-md p-1 text-slate-400 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-500/10"
                                >
                                  <Trash2 size={13} />
                                </button>
                              )}
                            </li>
                          )
                        })}
                      </ul>
                    )}

                    <div className="mt-3 flex flex-wrap gap-2">
                      {inv.balance > 0 && (
                        <button
                          type="button"
                          onClick={() => setScreen({ kind: 'payment', invoice: inv })}
                          className="rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-emerald-500"
                        >
                          Record payment
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => setScreen({ kind: 'invoice', invoice: inv })}
                        className="rounded-lg px-3 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
                      >
                        Edit invoice
                      </button>
                    </div>
                  </li>
                )
              })}
            </ul>
          )}
        </div>
      )}

      {screen.kind === 'invoice' && (
        <InvoiceForm
          customer={customer}
          invoice={screen.invoice && fresh(screen.invoice)}
          defaultCurrency={defaultCurrency}
          store={invoiceStore}
          canDelete={me.isAdmin}
          onDone={() => setScreen({ kind: 'list' })}
        />
      )}

      {screen.kind === 'payment' && (
        <PaymentForm invoice={fresh(screen.invoice)} store={paymentStore} onDone={() => setScreen({ kind: 'list' })} />
      )}
    </dialog>
  )
}

function InvoiceForm({
  customer,
  invoice,
  defaultCurrency,
  store,
  canDelete,
  onDone,
}: {
  customer: Customer
  invoice?: InvoiceView
  defaultCurrency: Currency
  store: Collection<Invoice>
  canDelete: boolean
  onDone: () => void
}) {
  const issued = today()
  const save = async (v: Values) => {
    const amount = Number(v.amount)
    if (!(amount > 0)) throw new Error('Enter an amount above zero.')
    if (v.dueOn < v.issuedOn) throw new Error('The due date can’t be before the day it was sent.')
    if (invoice && amount < invoice.paid) {
      throw new Error(`${formatMoney(invoice.paid, invoice.currency)} is already paid, so the amount can’t be lower than that.`)
    }
    const data = {
      customerId: customer.id,
      amount,
      currency: v.currency as Currency,
      issuedOn: v.issuedOn,
      dueOn: v.dueOn,
      note: v.note,
      ...(v.number ? { number: v.number } : {}),
    }
    if (invoice) await store.update(invoice.id, data)
    else await store.add(data)
    onDone()
  }

  return (
    <>
      {!invoice && (
        <p className="-mt-2 mb-4 text-sm text-slate-500 dark:text-slate-400">
          What {customer.company || customer.name} is being asked to pay. Record payments against it as they arrive, even in parts.
        </p>
      )}
      <RecordForm
        fields={[
          { name: 'amount', label: 'Amount', type: 'number', min: 0, required: true, half: true },
          { name: 'currency', label: 'Currency', type: 'select', half: true, options: currencies },
          { name: 'issuedOn', label: 'Sent on', type: 'date', required: true, half: true },
          { name: 'dueOn', label: 'Due on', type: 'date', required: true, half: true },
          ...(invoice ? [{ name: 'number', label: 'Invoice number', maxLength: 40, half: true }] : []),
          { name: 'note', label: 'Note (optional)', maxLength: 500, placeholder: 'e.g. December retainer' },
        ]}
        initial={{
          amount: String(invoice?.amount ?? (customer.mrr || '')),
          currency: invoice?.currency ?? customer.currency ?? defaultCurrency,
          issuedOn: invoice?.issuedOn ?? issued,
          dueOn: invoice?.dueOn ?? addDays(issued, DAYS_TO_PAY),
          number: invoice?.number ?? '',
          note: invoice?.note ?? '',
        }}
        submitLabel={invoice ? 'Save invoice' : 'Add invoice'}
        onSave={save}
        onCancel={onDone}
        onDelete={
          invoice && canDelete
            ? async () => {
                await store.remove(invoice.id)
                onDone()
              }
            : undefined
        }
      />
      {invoice && !canDelete && <p className="mt-3 text-xs text-slate-400">Only an admin can delete an invoice.</p>}
    </>
  )
}

function PaymentForm({
  invoice,
  store,
  onDone,
}: {
  invoice: InvoiceView
  store: Collection<Payment>
  onDone: () => void
}) {
  const save = async (v: Values) => {
    const amount = Number(v.amount)
    if (!(amount > 0)) throw new Error('Enter an amount above zero.')
    if (amount > invoice.balance + 0.004) {
      throw new Error(`That’s more than the ${formatMoney(invoice.balance, invoice.currency)} still owed on this invoice.`)
    }
    if (v.paidOn > today()) throw new Error('The payment date can’t be in the future.')
    await store.add({ invoiceId: invoice.id, amount, paidOn: v.paidOn, method: v.method, note: v.note })
    onDone()
  }

  return (
    <>
      <p className="-mt-2 mb-4 text-sm text-slate-500 dark:text-slate-400">
        {formatMoney(invoice.balance, invoice.currency)} of {formatMoney(invoice.amount, invoice.currency)} is still owed. Enter what actually arrived;
        a part payment leaves the rest owed.
      </p>
      <RecordForm
        fields={[
          { name: 'amount', label: `Amount received (${invoice.currency})`, type: 'number', min: 0, required: true, half: true },
          { name: 'paidOn', label: 'Received on', type: 'date', required: true, half: true },
          { name: 'method', label: 'Paid by', type: 'select', half: true, options: paymentMethods },
          { name: 'note', label: 'Note (optional)', maxLength: 500, half: true, placeholder: 'e.g. reference number' },
        ]}
        initial={{ amount: String(invoice.balance), paidOn: today(), method: paymentMethods[0], note: '' }}
        submitLabel="Record payment"
        onSave={save}
        onCancel={onDone}
      />
    </>
  )
}
