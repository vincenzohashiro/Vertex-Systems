import type { Currency, Invoice, Payment } from '../data/types'
import { useInvoices, usePayments } from './crmCollections'
import { today } from './format'

export type InvoiceStatus = 'Paid' | 'Part paid' | 'Overdue' | 'Unpaid'

export interface InvoiceView extends Invoice {
  paid: number
  balance: number
  status: InvoiceStatus
  payments: Payment[]
}

export const paymentMethods = ['Bank transfer', 'Wise', 'GCash', 'Maya', 'Cash', 'Card', 'PayPal', 'Cheque', 'Other']

/** Days a new invoice gives the customer to pay. */
export const DAYS_TO_PAY = 15

/** Cents-safe: 0.1 + 0.2 must not leave a 0.00000004 balance. */
const round = (value: number) => Math.round(value * 100) / 100

export function addDays(date: string, days: number) {
  const d = new Date(`${date}T00:00`)
  d.setDate(d.getDate() + days)
  return d.toLocaleDateString('en-CA')
}

export function daysLate(dueOn: string, on = today()) {
  return Math.round((new Date(`${on}T00:00`).getTime() - new Date(`${dueOn}T00:00`).getTime()) / 86_400_000)
}

/** Every invoice with what was paid against it, what is left, and where it stands. */
export function invoiceViews(invoices: Invoice[], payments: Payment[], on = today()): InvoiceView[] {
  const byInvoice = new Map<string, Payment[]>()
  for (const p of payments) byInvoice.set(p.invoiceId, [...(byInvoice.get(p.invoiceId) ?? []), p])
  return invoices
    .map((invoice) => {
      const list = (byInvoice.get(invoice.id) ?? []).sort((a, b) => b.paidOn.localeCompare(a.paidOn))
      const paid = round(list.reduce((sum, p) => sum + Number(p.amount), 0))
      const balance = round(Math.max(0, Number(invoice.amount) - paid))
      const status: InvoiceStatus =
        balance === 0 ? 'Paid' : invoice.dueOn < on ? 'Overdue' : paid > 0 ? 'Part paid' : 'Unpaid'
      return { ...invoice, amount: Number(invoice.amount), paid, balance, status, payments: list }
    })
    .sort((a, b) => b.issuedOn.localeCompare(a.issuedOn) || (b.number ?? '').localeCompare(a.number ?? ''))
}

/** Money received in a month ("2026-12"), each payment in its invoice's currency. */
export function collectedIn(month: string, invoices: Invoice[], payments: Payment[]) {
  const currencyOf = new Map<string, Currency>(invoices.map((i) => [i.id, i.currency]))
  return payments
    .filter((p) => p.paidOn.startsWith(month) && currencyOf.has(p.invoiceId))
    .map((p) => ({ amount: Number(p.amount), currency: currencyOf.get(p.invoiceId) }))
}

/** Invoices and payments together, kept live by realtime. */
export function useBilling() {
  const invoicesQuery = useInvoices()
  const paymentsQuery = usePayments()
  const views = invoiceViews(invoicesQuery.data, paymentsQuery.data)
  const error = invoicesQuery.error ?? paymentsQuery.error
  // Before 0011_billing.sql is run, the tables simply aren't there yet.
  const notSetUp = !!error && /schema cache|does not exist|relation/i.test(error)
  return {
    invoices: invoicesQuery,
    payments: paymentsQuery,
    views,
    loading: invoicesQuery.loading || paymentsQuery.loading,
    error: notSetUp ? null : error,
    notSetUp,
  }
}
