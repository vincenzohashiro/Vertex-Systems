import { ArrowDownLeft, ArrowUpRight, Download, Landmark, Lock, Minus, Plus, Scale, TrendingUp, Wallet } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import RecordDialog, { type Field, type Values } from '../components/RecordDialog'
import { Card, EditButton, ErrorNote, StatCard } from '../components/ui'
import type { FinanceEntry } from '../data/types'
import { paymentMethods, useBilling } from '../lib/billing'
import { useCustomers, useFinanceEntries } from '../lib/crmCollections'
import { useCrmPath } from '../lib/crmMode'
import {
  expenseCategories,
  incomeCategories,
  inRange,
  isMoneyIn,
  lastMonths,
  periodLabels,
  periodRange,
  transactions,
  type Period,
  type Transaction,
} from '../lib/finance'
import { currencies, formatDate, formatMoney, rateDay, today, useConvert, type Currency } from '../lib/format'
import { useMe } from '../lib/team'
import { downloadCsv } from '../lib/timeEntries'

type Filter = 'all' | 'in' | 'out'

/**
 * Money in and out of the business, for admins only. Revenue is what
 * customers actually paid (Customers > Billing) plus other income; expenses
 * are entered here. Everything is shown in the CRM's main currency at today's
 * exchange rates, with the original amounts in the list.
 */
export default function Finance() {
  const { isAdmin } = useMe()
  if (!isAdmin) {
    return (
      <Card className="mx-auto max-w-md text-center">
        <Lock className="mx-auto mb-3 text-slate-400" size={28} />
        <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">Finance is for admins</h2>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">Ask an admin if you need a figure from here.</p>
      </Card>
    )
  }
  return <FinanceBoard />
}

function FinanceBoard() {
  const entriesQuery = useFinanceEntries()
  const billing = useBilling()
  const customersQuery = useCustomers()
  const crmPath = useCrmPath()
  const { convert, target, rates } = useConvert()
  const [period, setPeriod] = useState<Period>('month')
  const [filter, setFilter] = useState<Filter>('all')
  const [editing, setEditing] = useState<FinanceEntry | { kind: FinanceEntry['kind'] } | null>(null)

  const notSetUp = !!entriesQuery.error && /schema cache|does not exist|relation/i.test(entriesQuery.error)
  const error = notSetUp ? null : (entriesQuery.error ?? billing.error ?? customersQuery.error)
  const loading = entriesQuery.loading || billing.loading || customersQuery.loading

  const all = transactions(notSetUp ? [] : entriesQuery.data, billing.views, customersQuery.data)
  const range = periodRange(period)
  const inPeriod = all.filter((t) => inRange(t.date, range))

  // Everything in the main currency. Without today's rates, foreign amounts
  // can't be added in, and the page says so.
  let unconverted = false
  const inMain = (amount: number, currency: Currency) => {
    if (currency === target) return amount
    const value = convert(amount, currency)
    if (value === null) unconverted = true
    return value ?? 0
  }
  const sum = (list: Transaction[]) => list.reduce((s, t) => s + inMain(t.amount, t.currency), 0)
  // Totals mix currencies at today's rates, so they are estimates: whole amounts only.
  const money = (value: number) => formatMoney(Math.round(value), target)

  const moneyIn = sum(inPeriod.filter(isMoneyIn))
  const fromCustomers = sum(inPeriod.filter((t) => t.type === 'payment'))
  const moneyOut = sum(inPeriod.filter((t) => t.type === 'expense'))
  const net = moneyIn - moneyOut
  const balance = sum(all.filter(isMoneyIn)) - sum(all.filter((t) => t.type === 'expense'))

  const owedInvoices = billing.views.filter((i) => i.balance > 0)
  const owed = owedInvoices.reduce((s, i) => s + inMain(i.balance, i.currency), 0)
  const overdue = owedInvoices.filter((i) => i.status === 'Overdue')
  const owedBy = new Map<string, { name: string; amount: number; overdue: boolean }>()
  for (const inv of owedInvoices) {
    const c = customersQuery.data.find((x) => x.id === inv.customerId)
    const row = owedBy.get(inv.customerId) ?? { name: c ? c.company || c.name : 'Customer', amount: 0, overdue: false }
    owedBy.set(inv.customerId, { ...row, amount: row.amount + inMain(inv.balance, inv.currency), overdue: row.overdue || inv.status === 'Overdue' })
  }
  const debtors = [...owedBy.values()].sort((a, b) => b.amount - a.amount).slice(0, 6)

  const byCategory = new Map<string, number>()
  for (const t of inPeriod.filter((x) => x.type === 'expense')) {
    const category = t.entry?.category ?? 'Other'
    byCategory.set(category, (byCategory.get(category) ?? 0) + inMain(t.amount, t.currency))
  }
  const categories = [...byCategory].sort((a, b) => b[1] - a[1])

  const months = lastMonths(12).map((m) => {
    const list = all.filter((t) => t.date.startsWith(m.key))
    return { month: m.label, in: Math.round(sum(list.filter(isMoneyIn))), out: Math.round(sum(list.filter((t) => t.type === 'expense'))) }
  })

  const shown = inPeriod.filter((t) => filter === 'all' || (filter === 'in' ? isMoneyIn(t) : !isMoneyIn(t)))
  const compact = (v: number) => new Intl.NumberFormat(undefined, { notation: 'compact', maximumFractionDigits: 1 }).format(v)
  const show = (value: number) => (loading ? '–' : money(value))

  const exportCsv = () =>
    downloadCsv(`vertex-finance-${periodLabels[period].toLowerCase().replace(/\s+/g, '-')}-${today()}.csv`, [
      ['Date', 'Type', 'Description', 'Category / invoice', 'Method', 'Amount', 'Currency', `Amount in ${target}`, 'Recorded by'],
      ...inPeriod.map((t) => {
        const signed = isMoneyIn(t) ? t.amount : -t.amount
        return [
          t.date,
          t.type === 'payment' ? 'Customer payment' : t.type === 'income' ? 'Other income' : 'Expense',
          t.title,
          t.detail,
          t.method ?? '',
          String(signed),
          t.currency,
          String(Math.round(inMain(signed, t.currency) * 100) / 100),
          t.by ?? '',
        ]
      }),
    ])

  return (
    <div className="space-y-4 sm:space-y-6">
      <ErrorNote>{error}</ErrorNote>
      {notSetUp && (
        <p className="rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-800 dark:bg-amber-500/10 dark:text-amber-300">
          Expenses aren't set up yet. Run supabase/migrations/0012_finance.sql in the Supabase SQL Editor. Customer payments are already shown.
        </p>
      )}

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-2">
          <select
            value={period}
            onChange={(e) => setPeriod(e.target.value as Period)}
            aria-label="Period"
            className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
          >
            {(Object.keys(periodLabels) as Period[]).map((p) => (
              <option key={p} value={p}>
                {periodLabels[p]}
              </option>
            ))}
          </select>
          <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-500 dark:bg-slate-800 dark:text-slate-400">
            <Lock size={11} /> Admins only
          </span>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={exportCsv}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
          >
            <Download size={15} /> Export
          </button>
          {!notSetUp && (
            <>
              <button
                type="button"
                onClick={() => setEditing({ kind: 'income' })}
                className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-200 bg-white px-3 py-2 text-sm font-medium text-emerald-700 hover:bg-emerald-50 dark:border-emerald-500/30 dark:bg-slate-900 dark:text-emerald-300 dark:hover:bg-emerald-500/10"
              >
                <Plus size={15} /> Income
              </button>
              <button
                type="button"
                onClick={() => setEditing({ kind: 'expense' })}
                className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-3.5 py-2 text-sm font-medium text-white hover:bg-blue-500"
              >
                <Minus size={15} /> Add expense
              </button>
            </>
          )}
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        <StatCard label="Money In" value={show(moneyIn)} icon={ArrowDownLeft} accent="emerald" trend={loading ? undefined : `${money(fromCustomers)} from customers`} />
        <StatCard label="Money Out" value={show(moneyOut)} icon={ArrowUpRight} accent="rose" trend={loading ? undefined : categories[0] ? `Most on ${categories[0][0]}` : 'No expenses'} />
        <StatCard
          label="Net Profit"
          value={loading ? '–' : `${net < 0 ? '−' : ''}${money(Math.abs(net))}`}
          icon={TrendingUp}
          accent={net < 0 ? 'rose' : 'blue'}
          trend={loading ? undefined : moneyIn > 0 ? `${Math.round((net / moneyIn) * 100)}% margin` : periodLabels[period]}
        />
        <StatCard
          label="Balance"
          value={loading ? '–' : `${balance < 0 ? '−' : ''}${money(Math.abs(balance))}`}
          icon={Wallet}
          accent="amber"
          trend="All time: money in minus money out"
        />
      </div>
      {(unconverted || (rates && all.some((t) => t.currency !== target))) && (
        <p className="-mt-2 text-xs text-slate-400">
          {unconverted
            ? 'Exchange rates are unavailable right now, so amounts in other currencies are left out of the totals.'
            : `Other currencies converted to ${target} at ${rateDay(rates!.date)} rates.`}
        </p>
      )}

      <div className="grid grid-cols-1 gap-4 sm:gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <h2 className="mb-4 text-sm font-semibold text-slate-900 dark:text-slate-100">Last 12 months</h2>
          <ResponsiveContainer width="100%" height={240}>
            <BarChart data={months} barGap={2}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
              <XAxis dataKey="month" tick={{ fontSize: 12 }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fontSize: 12 }} axisLine={false} tickLine={false} tickFormatter={compact} width={44} />
              <Tooltip formatter={(v, name) => [money(Number(v)), name === 'in' ? 'Money in' : 'Money out']} />
              <Legend formatter={(v) => (v === 'in' ? 'Money in' : 'Money out')} />
              <Bar dataKey="in" fill="#10b981" radius={[4, 4, 0, 0]} />
              <Bar dataKey="out" fill="#f43f5e" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </Card>

        <Card>
          <div className="mb-3 flex items-start justify-between gap-2">
            <div>
              <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">Owed by customers</h2>
              <p className="text-xs text-slate-400">Unpaid invoices, any date</p>
            </div>
            <Landmark size={18} className="text-slate-400" />
          </div>
          <p className="text-2xl font-semibold tabular-nums text-slate-900 dark:text-slate-100">{show(owed)}</p>
          <p className={`text-xs ${overdue.length ? 'text-rose-600 dark:text-rose-400' : 'text-slate-400'}`}>
            {owedInvoices.length} unpaid {owedInvoices.length === 1 ? 'invoice' : 'invoices'}
            {overdue.length > 0 && ` · ${overdue.length} overdue`}
          </p>
          <ul className="mt-4 space-y-2">
            {debtors.map((d) => (
              <li key={d.name} className="flex items-center justify-between gap-3 text-sm">
                <span className="truncate text-slate-700 dark:text-slate-300">
                  {d.name}
                  {d.overdue && <span className="ml-1.5 text-xs text-rose-600 dark:text-rose-400">overdue</span>}
                </span>
                <span className="shrink-0 tabular-nums text-slate-600 dark:text-slate-300">{money(d.amount)}</span>
              </li>
            ))}
          </ul>
          <Link to={crmPath('/customers')} className="mt-4 inline-block text-xs font-medium text-blue-600 hover:underline dark:text-blue-400">
            Record payments in Customers
          </Link>
        </Card>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:gap-6 lg:grid-cols-3">
        <Card>
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">Expenses by category</h2>
            <Scale size={18} className="text-slate-400" />
          </div>
          {categories.length === 0 ? (
            <p className="py-6 text-center text-sm text-slate-400">No expenses in {periodLabels[period].toLowerCase()}.</p>
          ) : (
            <ul className="space-y-3">
              {categories.map(([name, amount]) => (
                <li key={name}>
                  <div className="flex items-center justify-between gap-3 text-sm">
                    <span className="truncate text-slate-700 dark:text-slate-300">{name}</span>
                    <span className="shrink-0 tabular-nums text-slate-600 dark:text-slate-300">{money(amount)}</span>
                  </div>
                  <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800" aria-hidden="true">
                    <div className="h-full rounded-full bg-rose-400" style={{ width: `${moneyOut ? (amount / moneyOut) * 100 : 0}%` }} />
                  </div>
                </li>
              ))}
            </ul>
          )}
        </Card>

        <Card className="lg:col-span-2">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">Transactions · {periodLabels[period]}</h2>
            <div role="tablist" aria-label="Show" className="flex rounded-lg bg-slate-100 p-0.5 text-xs dark:bg-slate-800">
              {(['all', 'in', 'out'] as Filter[]).map((f) => (
                <button
                  key={f}
                  type="button"
                  role="tab"
                  aria-selected={filter === f}
                  onClick={() => setFilter(f)}
                  className={`rounded-md px-2.5 py-1 font-medium ${
                    filter === f ? 'bg-white text-slate-900 shadow-sm dark:bg-slate-700 dark:text-slate-100' : 'text-slate-500 dark:text-slate-400'
                  }`}
                >
                  {f === 'all' ? 'All' : f === 'in' ? 'Money in' : 'Money out'}
                </button>
              ))}
            </div>
          </div>
          {shown.length === 0 ? (
            <p className="py-6 text-center text-sm text-slate-400">{loading ? 'Loading...' : `Nothing recorded in ${periodLabels[period].toLowerCase()}.`}</p>
          ) : (
            <ul className="divide-y divide-slate-100 dark:divide-slate-800">
              {shown.map((t) => {
                const incoming = isMoneyIn(t)
                return (
                  <li key={t.id} className="flex items-center gap-3 py-2.5">
                    <span
                      className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full ${
                        incoming ? 'bg-emerald-50 text-emerald-600 dark:bg-emerald-500/10 dark:text-emerald-400' : 'bg-rose-50 text-rose-600 dark:bg-rose-500/10 dark:text-rose-400'
                      }`}
                      aria-hidden="true"
                    >
                      {incoming ? <ArrowDownLeft size={15} /> : <ArrowUpRight size={15} />}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium text-slate-800 dark:text-slate-200">{t.title}</p>
                      <p className="truncate text-xs text-slate-500 dark:text-slate-400">
                        {formatDate(t.date).replace(/^\w+, /, '')} · {t.detail}
                        {t.method && ` · ${t.method}`}
                      </p>
                    </div>
                    <div className="shrink-0 text-right">
                      <p className={`text-sm font-semibold tabular-nums ${incoming ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-400'}`}>
                        {incoming ? '+' : '−'}
                        {formatMoney(t.amount, t.currency)}
                      </p>
                      {t.currency !== target && rates && <p className="text-xs tabular-nums text-slate-400">≈ {money(inMain(t.amount, t.currency))}</p>}
                    </div>
                    {t.entry ? (
                      <EditButton label={t.title} onClick={() => setEditing(t.entry!)} />
                    ) : (
                      <span className="w-[26px] shrink-0" title="Customer payments are edited in Customers > Billing" />
                    )}
                  </li>
                )
              })}
            </ul>
          )}
        </Card>
      </div>

      {editing && (
        <EntryDialog
          entry={'id' in editing ? editing : null}
          kind={editing.kind}
          defaultCurrency={target}
          onSave={async (data) => {
            if ('id' in editing) await entriesQuery.update(editing.id, data)
            else await entriesQuery.add(data)
          }}
          onDelete={'id' in editing ? () => entriesQuery.remove(editing.id) : undefined}
          onClose={() => setEditing(null)}
        />
      )}
    </div>
  )
}

function EntryDialog({
  entry,
  kind,
  defaultCurrency,
  onSave,
  onDelete,
  onClose,
}: {
  entry: FinanceEntry | null
  kind: FinanceEntry['kind']
  defaultCurrency: Currency
  onSave: (data: Omit<FinanceEntry, 'id'>) => Promise<void>
  onDelete?: () => Promise<void>
  onClose: () => void
}) {
  const expense = kind === 'expense'
  const fields: Field[] = [
    { name: 'amount', label: 'Amount', type: 'number', min: 0, required: true, half: true },
    { name: 'currency', label: 'Currency', type: 'select', half: true, options: currencies },
    { name: 'entryDate', label: expense ? 'Paid on' : 'Received on', type: 'date', required: true, half: true },
    { name: 'category', label: 'Category', type: 'select', half: true, options: expense ? expenseCategories : incomeCategories },
    { name: 'description', label: expense ? 'What for / paid to' : 'From / what for', maxLength: 200, placeholder: expense ? 'e.g. Meta ads, Canva, video editor' : 'e.g. Owner top-up' },
    { name: 'method', label: expense ? 'Paid by' : 'Received by', type: 'select', half: true, options: paymentMethods },
    { name: 'note', label: 'Note (optional)', maxLength: 500, half: true },
  ]
  const save = async (v: Values) => {
    const amount = Number(v.amount)
    if (!(amount > 0)) throw new Error('Enter an amount above zero.')
    await onSave({
      kind,
      amount,
      currency: v.currency as Currency,
      entryDate: v.entryDate,
      category: v.category,
      description: v.description,
      method: v.method,
      note: v.note,
    })
  }
  return (
    <RecordDialog
      title={`${entry ? 'Edit' : 'Add'} ${expense ? 'expense' : 'income'}`}
      fields={fields}
      initial={{
        amount: entry ? String(entry.amount) : '',
        currency: entry?.currency ?? defaultCurrency,
        entryDate: entry?.entryDate ?? today(),
        category: entry?.category ?? (expense ? expenseCategories[0] : incomeCategories[0]),
        description: entry?.description ?? '',
        method: entry?.method ?? paymentMethods[0],
        note: entry?.note ?? '',
      }}
      submitLabel={entry ? 'Save' : expense ? 'Add expense' : 'Add income'}
      onSave={save}
      onDelete={onDelete}
      onClose={onClose}
    />
  )
}
