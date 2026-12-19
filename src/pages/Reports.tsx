import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { useState } from 'react'
import { useCustomers, useLeads } from '../lib/crmCollections'
import { Card, EmptyNote, ErrorNote, StatCard } from '../components/ui'
import type { Lead } from '../data/types'
import { useCrmMode } from '../lib/crmMode'
import { shortName } from '../lib/team'
import { currencies, formatMoney, rateDay, useConvert, useDefaultCurrency, useMoney, useMoneyTotal, type Currency } from '../lib/format'
import { DollarSign, TrendingUp, Users, Percent } from 'lucide-react'

const mrrColors = ['#10b981', '#6366f1', '#f59e0b']
const pieColors = ['#6366f1', '#0ea5e9', '#10b981', '#f59e0b', '#15803d', '#94a3b8']

/** Value of leads added in each of the last six months. */
function pipelineByMonth(leads: Lead[], now: Date) {
  return Array.from({ length: 6 }, (_, i) => {
    const month = new Date(now.getFullYear(), now.getMonth() - 5 + i, 1)
    const value = leads
      .filter((l) => {
        const created = new Date(l.createdAt)
        return created.getFullYear() === month.getFullYear() && created.getMonth() === month.getMonth()
      })
      .reduce((sum, l) => sum + l.value, 0)
    return { month: month.toLocaleDateString(undefined, { month: 'short' }), value }
  })
}

type Period = 'this' | 'last' | 'all'

const periodLabels: Record<Period, string> = { this: 'This month', last: 'Last month', all: 'All time' }

/** Leads each teammate added in the period, and how far they got: the basis for commission. */
function addedByPerson(leads: Lead[], period: Period, now: Date) {
  const month = new Date(now.getFullYear(), now.getMonth() - (period === 'last' ? 1 : 0), 1)
  const inPeriod = (l: Lead) => {
    if (period === 'all') return true
    const created = new Date(l.createdAt)
    return created.getFullYear() === month.getFullYear() && created.getMonth() === month.getMonth()
  }
  const rows = new Map<string, { key: string; name: string; added: number; working: number; won: number; wonValue: number }>()
  for (const lead of leads) {
    if (!lead.addedByName || !inPeriod(lead)) continue
    const key = lead.addedBy ?? lead.addedByName
    const row = rows.get(key) ?? { key, name: lead.addedByName, added: 0, working: 0, won: 0, wonValue: 0 }
    row.added += 1
    if (['Contacted', 'Qualified', 'Proposal'].includes(lead.status)) row.working += 1
    if (lead.status === 'Won') {
      row.won += 1
      row.wonValue += lead.value
    }
    rows.set(key, row)
  }
  return [...rows.values()].sort((a, b) => b.won - a.won || b.added - a.added || a.name.localeCompare(b.name))
}


// Axis labels: 140000 reads better as 140K on a narrow chart.
const compact = (value: number) => new Intl.NumberFormat('en', { notation: 'compact' }).format(value)

export default function Reports() {
  const { data: leads, loading: leadsLoading, error: leadsError } = useLeads()
  const { data: allCustomers, loading: customersLoading, error: customersError } = useCustomers()
  const { demo } = useCrmMode()
  const money = useMoney()
  const moneyTotal = useMoneyTotal()
  const defaultCurrency = useDefaultCurrency()
  const customers = allCustomers.filter((c) => c.health !== 'Churned')
  // The demo's sample leads stop in September 2026.
  const now = demo ? new Date(2026, 8, 1) : new Date()
  const monthlyPipeline = pipelineByMonth(leads, now)
  const [period, setPeriod] = useState<Period>(demo ? 'all' : 'this')
  const byPerson = addedByPerson(leads, period, now)

  const leadsByStatus = (['New', 'Contacted', 'Qualified', 'Proposal', 'Won', 'Lost'] as const).map((status) => ({
    status,
    count: leads.filter((l) => l.status === status).length,
  }))

  // Converted into pesos at today's rates; without rates, one bar per currency.
  const { convert, rates } = useConvert()
  const currencyOf = (c: { currency?: Currency }) => (rates ? defaultCurrency : (c.currency ?? defaultCurrency))
  const mrrCurrencies = currencies.filter((cur) => customers.some((c) => currencyOf(c) === cur.value))
  const revenueByPlan = (['Starter', 'Growth', 'Enterprise'] as const).map((plan) => ({
    plan,
    ...Object.fromEntries(
      mrrCurrencies.map((cur) => [
        cur.value,
        Math.round(
          customers
            .filter((c) => c.plan === plan && currencyOf(c) === cur.value)
            .reduce((sum, c) => sum + (convert(c.mrr, c.currency) ?? c.mrr), 0),
        ),
      ]),
    ),
  }))

  const totalMrr = moneyTotal(customers.map((c) => ({ amount: c.mrr, currency: c.currency })))
  const qualified = leads.filter((l) => ['Qualified', 'Proposal', 'Won'].includes(l.status)).length
  const qualificationRate = leads.length ? Math.round((qualified / leads.length) * 100) : 0
  // Leads nobody has priced yet would drag the average toward zero.
  const priced = leads.filter((l) => l.value > 0)
  const avgDealSize = priced.length ? Math.round(priced.reduce((sum, l) => sum + l.value, 0) / priced.length) : 0

  // Charts and totals from half-loaded data would look like real results.
  const loading = leadsLoading || customersLoading
  const error = leadsError ?? customersError
  if (loading || error) {
    return (
      <>
        <ErrorNote>{error}</ErrorNote>
        <EmptyNote loading={loading} error={error}>
          {null}
        </EmptyNote>
      </>
    )
  }

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        <StatCard label="Total MRR" value={totalMrr.value} icon={DollarSign} accent="emerald" trend={totalMrr.detail} />
        <StatCard label="Avg Deal Size" value={money(avgDealSize)} icon={TrendingUp} accent="blue" />
        <StatCard label="Active Customers" value={String(customers.length)} icon={Users} accent="amber" />
        <StatCard label="Qualification Rate" value={`${qualificationRate}%`} icon={Percent} accent="rose" />
      </div>

      <div className="grid grid-cols-1 gap-4 sm:gap-6 lg:grid-cols-2">
        <Card>
          <h2 className="mb-4 text-sm font-semibold text-slate-900 dark:text-slate-100">Value of New Leads (6 mo)</h2>
          <ResponsiveContainer width="100%" height={260}>
            <BarChart data={monthlyPipeline}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
              <XAxis dataKey="month" tick={{ fontSize: 12 }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fontSize: 12 }} axisLine={false} tickLine={false} width={40} tickFormatter={compact} />
              <Tooltip formatter={(v) => money(Number(v))} />
              <Bar dataKey="value" fill="#6366f1" radius={[6, 6, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </Card>

        <Card>
          <h2 className="mb-4 text-sm font-semibold text-slate-900 dark:text-slate-100">Leads by Status</h2>
          <ResponsiveContainer width="100%" height={260}>
            <PieChart>
              <Pie data={leadsByStatus} dataKey="count" nameKey="status" innerRadius={60} outerRadius={90} paddingAngle={2}>
                {leadsByStatus.map((entry, i) => (
                  <Cell key={entry.status} fill={pieColors[i % pieColors.length]} />
                ))}
              </Pie>
              <Tooltip />
            </PieChart>
          </ResponsiveContainer>
          <div className="mt-2 flex flex-wrap justify-center gap-3">
            {leadsByStatus.map((entry, i) => (
              <div key={entry.status} className="flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
                <span className="h-2 w-2 rounded-full" style={{ backgroundColor: pieColors[i % pieColors.length] }} />
                {entry.status} ({entry.count})
              </div>
            ))}
          </div>
        </Card>
      </div>

      <Card>
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">Leads Added per Person</h2>
            <p className="text-xs text-slate-400">
              For commission. Counted by when the lead was added; website and finder leads are left out.
            </p>
          </div>
          <select
            value={period}
            onChange={(e) => setPeriod(e.target.value as Period)}
            aria-label="Period"
            className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-sm text-slate-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
          >
            {(Object.keys(periodLabels) as Period[]).map((p) => (
              <option key={p} value={p}>
                {periodLabels[p]}
              </option>
            ))}
          </select>
        </div>
        {byPerson.length === 0 ? (
          <p className="py-6 text-center text-sm text-slate-400">No leads added by the team in this period.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="text-xs uppercase tracking-wide text-slate-400">
                  <th className="pb-2 pr-3 font-medium">Person</th>
                  <th className="whitespace-nowrap px-2 pb-2 text-right font-medium">Added</th>
                  <th className="whitespace-nowrap px-2 pb-2 text-right font-medium">Open</th>
                  <th className="whitespace-nowrap px-2 pb-2 text-right font-medium">Won</th>
                  <th className="whitespace-nowrap pb-2 pl-2 text-right font-medium">Won value</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 tabular-nums dark:divide-slate-800">
                {byPerson.map((row) => (
                  <tr key={row.key}>
                    <td className="py-2.5 pr-3 font-medium text-slate-800 dark:text-slate-200" title={row.name}>{shortName(row.name)}</td>
                    <td className="px-2 py-2.5 text-right text-slate-600 dark:text-slate-300">{row.added}</td>
                    <td className="px-2 py-2.5 text-right text-slate-600 dark:text-slate-300">{row.working}</td>
                    <td className="px-2 py-2.5 text-right text-slate-600 dark:text-slate-300">{row.won}</td>
                    <td className="whitespace-nowrap py-2.5 pl-2 text-right text-slate-600 dark:text-slate-300">{row.wonValue > 0 ? money(row.wonValue) : '-'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      <Card>
        <div className="mb-4">
          <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">MRR by Plan</h2>
          {rates && customers.some((c) => (c.currency ?? defaultCurrency) !== defaultCurrency) && (
            <p className="text-xs text-slate-400">Converted at {rateDay(rates.date)} exchange rates.</p>
          )}
        </div>
        <ResponsiveContainer width="100%" height={220}>
          <BarChart data={revenueByPlan} layout="vertical">
            <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" horizontal={false} />
            <XAxis type="number" tick={{ fontSize: 12 }} axisLine={false} tickLine={false} tickFormatter={compact} />
            <YAxis dataKey="plan" type="category" tick={{ fontSize: 12 }} axisLine={false} tickLine={false} width={72} />
            <Tooltip formatter={(v, name) => [formatMoney(Number(v), name as Currency), currencies.find((c) => c.value === name)?.label ?? name]} />
            {mrrCurrencies.length > 1 && <Legend formatter={(value) => currencies.find((c) => c.value === value)?.label ?? value} />}
            {mrrCurrencies.map((cur, i) => (
              <Bar key={cur.value} dataKey={cur.value} name={cur.value} fill={mrrColors[i]} radius={[0, 6, 6, 0]} />
            ))}
          </BarChart>
        </ResponsiveContainer>
      </Card>
    </div>
  )
}
