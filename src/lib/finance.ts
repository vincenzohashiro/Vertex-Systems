import type { Currency, Customer, FinanceEntry } from '../data/types'
import type { InvoiceView } from './billing'
import { today } from './format'

export const expenseCategories = [
  'Salaries',
  'Contractors',
  'Software & AI tools',
  'Advertising',
  'Hosting & domains',
  'Equipment',
  'Office & utilities',
  'Transport',
  'Taxes & government fees',
  'Bank & transfer fees',
  'Other',
]
export const incomeCategories = ['Opening balance', 'Owner contribution', 'Investment', 'Refund', 'Interest', 'Other income']

export type Period = 'month' | 'last' | 'year' | 'all'
export const periodLabels: Record<Period, string> = { month: 'This month', last: 'Last month', year: 'This year', all: 'All time' }

/** First and last day (YYYY-MM-DD) of a period; all time has no limits. */
export function periodRange(period: Period, now = new Date()): { from?: string; to?: string } {
  const iso = (d: Date) => d.toLocaleDateString('en-CA')
  const y = now.getFullYear()
  const m = now.getMonth()
  if (period === 'month') return { from: iso(new Date(y, m, 1)), to: iso(new Date(y, m + 1, 0)) }
  if (period === 'last') return { from: iso(new Date(y, m - 1, 1)), to: iso(new Date(y, m, 0)) }
  if (period === 'year') return { from: `${y}-01-01`, to: `${y}-12-31` }
  return {}
}

export const inRange = (date: string, range: { from?: string; to?: string }) =>
  (!range.from || date >= range.from) && (!range.to || date <= range.to)

/** One line of the ledger: a customer payment, other income, or an expense. */
export interface Transaction {
  id: string
  date: string
  type: 'payment' | 'income' | 'expense'
  amount: number
  currency: Currency
  title: string
  detail: string
  method?: string
  by?: string
  /** Set for income and expenses, which are edited here. Payments are edited in Customers > Billing. */
  entry?: FinanceEntry
}

export function transactions(entries: FinanceEntry[], invoices: InvoiceView[], customers: Customer[]): Transaction[] {
  const nameOf = new Map(customers.map((c) => [c.id, c.company || c.name]))
  const payments: Transaction[] = invoices.flatMap((inv) =>
    inv.payments.map((p) => ({
      id: `pay-${p.id}`,
      date: p.paidOn,
      type: 'payment' as const,
      amount: Number(p.amount),
      currency: inv.currency,
      title: nameOf.get(inv.customerId) ?? 'Customer',
      detail: `Payment on ${inv.number ?? 'invoice'}`,
      method: p.method,
      by: p.recordedByName,
    })),
  )
  const others: Transaction[] = entries.map((e) => ({
    id: `fin-${e.id}`,
    date: e.entryDate,
    type: e.kind,
    amount: Number(e.amount),
    currency: e.currency,
    title: e.description || e.category,
    detail: e.description ? e.category : e.kind === 'expense' ? 'Expense' : 'Income',
    method: e.method,
    by: e.recordedByName,
    entry: e,
  }))
  return [...payments, ...others].sort((a, b) => b.date.localeCompare(a.date) || a.id.localeCompare(b.id))
}

export const isMoneyIn = (t: Transaction) => t.type !== 'expense'

/** The last `count` months, oldest first, as "2026-12" keys with short labels. */
export function lastMonths(count: number, now = new Date()) {
  return Array.from({ length: count }, (_, i) => {
    const d = new Date(now.getFullYear(), now.getMonth() - (count - 1) + i, 1)
    return { key: d.toLocaleDateString('en-CA').slice(0, 7), label: d.toLocaleDateString(undefined, { month: 'short' }) }
  })
}

export const thisMonth = () => today().slice(0, 7)
