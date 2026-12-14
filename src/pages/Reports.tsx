import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { useCustomers, useLeads } from '../lib/crmCollections'
import { Card, EmptyNote, ErrorNote, StatCard } from '../components/ui'
import type { Lead } from '../data/types'
import { useCrmMode } from '../lib/crmMode'
import { useMoney } from '../lib/format'
import { DollarSign, TrendingUp, Users, Percent } from 'lucide-react'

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

export default function Reports() {
  const { data: leads, loading: leadsLoading, error: leadsError } = useLeads()
  const { data: allCustomers, loading: customersLoading, error: customersError } = useCustomers()
  const { demo } = useCrmMode()
  const money = useMoney()
  const customers = allCustomers.filter((c) => c.health !== 'Churned')
  // The demo's sample leads stop in September 2026.
  const monthlyPipeline = pipelineByMonth(leads, demo ? new Date(2026, 8, 1) : new Date())

  const leadsByStatus = (['New', 'Contacted', 'Qualified', 'Proposal', 'Won', 'Lost'] as const).map((status) => ({
    status,
    count: leads.filter((l) => l.status === status).length,
  }))

  const revenueByPlan = (['Starter', 'Growth', 'Enterprise'] as const).map((plan) => ({
    plan,
    mrr: customers.filter((c) => c.plan === plan).reduce((sum, c) => sum + c.mrr, 0),
  }))

  const totalMrr = customers.reduce((sum, c) => sum + c.mrr, 0)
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
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="Total MRR" value={money(totalMrr)} icon={DollarSign} accent="emerald" />
        <StatCard label="Avg Deal Size" value={money(avgDealSize)} icon={TrendingUp} accent="blue" />
        <StatCard label="Active Customers" value={String(customers.length)} icon={Users} accent="amber" />
        <StatCard label="Qualification Rate" value={`${qualificationRate}%`} icon={Percent} accent="rose" />
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Card>
          <h2 className="mb-4 text-sm font-semibold text-slate-900 dark:text-slate-100">Value of New Leads (6 mo)</h2>
          <ResponsiveContainer width="100%" height={260}>
            <BarChart data={monthlyPipeline}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
              <XAxis dataKey="month" tick={{ fontSize: 12 }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fontSize: 12 }} axisLine={false} tickLine={false} width={48} />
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
        <h2 className="mb-4 text-sm font-semibold text-slate-900 dark:text-slate-100">MRR by Plan</h2>
        <ResponsiveContainer width="100%" height={220}>
          <BarChart data={revenueByPlan} layout="vertical">
            <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" horizontal={false} />
            <XAxis type="number" tick={{ fontSize: 12 }} axisLine={false} tickLine={false} />
            <YAxis dataKey="plan" type="category" tick={{ fontSize: 12 }} axisLine={false} tickLine={false} width={80} />
            <Tooltip formatter={(v) => money(Number(v))} />
            <Bar dataKey="mrr" fill="#10b981" radius={[0, 6, 6, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </Card>
    </div>
  )
}
