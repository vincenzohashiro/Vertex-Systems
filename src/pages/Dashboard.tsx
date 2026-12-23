import { CalendarCheck, Users, UserCheck, DollarSign, ListChecks } from 'lucide-react'
import { Link } from 'react-router-dom'
import {
  useActivity,
  useAppointments,
  useCustomers,
  useLeads,
  useTasks,
} from '../lib/crmCollections'
import { collectedIn, useBilling } from '../lib/billing'
import { Badge, Card, EmptyNote, ErrorNote, StatCard } from '../components/ui'
import { useCrmMode, useCrmPath } from '../lib/crmMode'
import { formatDate, formatDateTime, today, useMoney, useMoneyTotal } from '../lib/format'
import { useMe } from '../lib/team'

export default function Dashboard() {
  const leadsQuery = useLeads()
  const customersQuery = useCustomers()
  const appointmentsQuery = useAppointments()
  const tasksQuery = useTasks()
  const activityQuery = useActivity(5)
  const { demo } = useCrmMode()
  const money = useMoney()
  const moneyTotal = useMoneyTotal()
  const crmPath = useCrmPath()
  // Money totals are for admins (they live on the Finance page).
  const { isAdmin } = useMe()

  const queries = [leadsQuery, customersQuery, appointmentsQuery, tasksQuery, activityQuery]
  const error = queries.find((q) => q.error)?.error
  const leads = leadsQuery.data
  const tasks = tasksQuery.data

  const openLeads = leads.filter((l) => l.status !== 'Lost' && l.status !== 'Won')
  const pipelineValue = openLeads.reduce((sum, l) => sum + l.value, 0)
  const customers = customersQuery.data.filter((c) => c.health !== 'Churned')
  const newCustomers = customers.filter((c) => c.since.startsWith(today().slice(0, 7))).length
  const mrr = moneyTotal(customers.map((c) => ({ amount: c.mrr, currency: c.currency })))
  // Revenue is what customers actually paid this month, not what they were billed:
  // they pay late and in parts. Before invoices are set up, fall back to the fees.
  const billing = useBilling()
  const collected = moneyTotal(collectedIn(today().slice(0, 7), billing.invoices.data, billing.payments.data))
  const unpaid = billing.views.filter((i) => i.balance > 0)
  const overdue = unpaid.filter((i) => i.status === 'Overdue').length
  const owed = moneyTotal(unpaid.map((i) => ({ amount: i.balance, currency: i.currency })))
  const revenueCard = billing.notSetUp
    ? { label: 'Monthly Fees', query: customersQuery, value: mrr.value, trend: 'Expected, not yet paid. Set up invoices to track payments.' }
    : {
        label: 'Collected This Month',
        query: { loading: billing.loading, error: billing.error },
        value: collected.value,
        trend: unpaid.length === 0 ? 'Nothing owed' : `${owed.value} still owed${overdue ? ` · ${overdue} overdue` : ''}`,
      }
  const openTasks = tasks.filter((t) => !t.done).length
  // The demo's sample dates are fixed, so there everything counts as upcoming.
  const upcoming = appointmentsQuery.data
    .filter((a) => demo || a.date >= today())
    .sort((a, b) => `${a.date} ${a.time}`.localeCompare(`${b.date} ${b.time}`))
    .slice(0, 4)
  const upcomingCount = appointmentsQuery.data.filter((a) => demo || a.date >= today()).length
  const recentActivity = activityQuery.data
  // While loading or after a failure, a zero would read as a real number.
  const stat = (query: { loading: boolean; error: string | null }, value: string) =>
    query.loading || query.error ? '–' : value

  return (
    <div className="space-y-4 sm:space-y-6">
      <ErrorNote>{error}</ErrorNote>
      <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        <StatCard label="Open Leads" value={stat(leadsQuery, String(openLeads.length))} icon={Users} accent="blue" trend={`${money(pipelineValue)} pipeline`} />
        <StatCard label="Active Customers" value={stat(customersQuery, String(customers.length))} icon={UserCheck} accent="emerald" trend={`${newCustomers} new this month`} />
        {isAdmin ? (
          <StatCard
            label={revenueCard.label}
            value={stat(revenueCard.query, revenueCard.value)}
            icon={DollarSign}
            accent="amber"
            trend={revenueCard.query.loading || revenueCard.query.error ? undefined : revenueCard.trend}
          />
        ) : (
          <StatCard
            label="Upcoming Appointments"
            value={stat(appointmentsQuery, String(upcomingCount))}
            icon={CalendarCheck}
            accent="amber"
            trend={upcoming[0] ? `Next: ${formatDate(upcoming[0].date)}` : 'Nothing booked'}
          />
        )}
        <StatCard label="Open Tasks" value={stat(tasksQuery, String(openTasks))} icon={ListChecks} accent="rose" trend={`${tasks.length - openTasks} completed`} />
      </div>

      <div className="grid grid-cols-1 gap-4 sm:gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">Upcoming Appointments</h2>
            <Link to={crmPath('/appointments')} className="text-xs font-medium text-blue-600 hover:underline dark:text-blue-400">
              View all
            </Link>
          </div>
          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {upcoming.map((a) => (
              <div key={a.id} className="flex items-center justify-between gap-3 py-3 first:pt-0 last:pb-0">
                <div className="min-w-0">
                  <p className="text-sm font-medium text-slate-800 dark:text-slate-200">{a.title}</p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">{a.with}</p>
                </div>
                <div className="shrink-0 text-right">
                  <p className="text-sm text-slate-700 dark:text-slate-300">{formatDate(a.date)}</p>
                  <p className="text-xs text-slate-400">{a.time}</p>
                </div>
              </div>
            ))}
          </div>
          {upcoming.length === 0 && (
            <EmptyNote loading={appointmentsQuery.loading} error={appointmentsQuery.error}>
              Nothing scheduled.
            </EmptyNote>
          )}
        </Card>

        <Card>
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">Recent Activity</h2>
            <Link to={crmPath('/activity')} className="text-xs font-medium text-blue-600 hover:underline dark:text-blue-400">
              View all
            </Link>
          </div>
          <ul className="space-y-3">
            {recentActivity.map((item) => (
              <li key={item.id} className="text-sm">
                <p className="text-slate-700 dark:text-slate-300">{item.message}</p>
                <p className="text-xs text-slate-400">
                  {item.actor} · {formatDateTime(item.timestamp)}
                </p>
              </li>
            ))}
          </ul>
          {recentActivity.length === 0 && (
            <EmptyNote loading={activityQuery.loading} error={activityQuery.error}>
              No activity yet.
            </EmptyNote>
          )}
        </Card>
      </div>

      <Card>
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">Pipeline Snapshot</h2>
          <Link to={crmPath('/leads')} className="text-xs font-medium text-blue-600 hover:underline dark:text-blue-400">
            View leads
          </Link>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="text-xs uppercase tracking-wide text-slate-400">
                <th className="pb-2 font-medium">Lead</th>
                <th className="hidden pb-2 font-medium sm:table-cell">Company</th>
                <th className="pb-2 font-medium">Status</th>
                <th className="pb-2 text-right font-medium">Value</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {openLeads.slice(0, 5).map((lead) => (
                <tr key={lead.id}>
                  <td className="py-2.5 pr-3">
                    <p className="font-medium text-slate-800 dark:text-slate-200">{lead.name}</p>
                    <p className="text-xs text-slate-500 sm:hidden dark:text-slate-400">{lead.company}</p>
                  </td>
                  <td className="hidden py-2.5 pr-3 text-slate-500 sm:table-cell dark:text-slate-400">{lead.company}</td>
                  <td className="py-2.5 pr-3">
                    <Badge>{lead.status}</Badge>
                  </td>
                  <td className="whitespace-nowrap py-2.5 text-right tabular-nums text-slate-700 dark:text-slate-300">{lead.value > 0 ? money(lead.value) : '-'}</td>
                </tr>
              ))}
            </tbody>
          </table>
          {openLeads.length === 0 && (
            <EmptyNote loading={leadsQuery.loading} error={leadsQuery.error}>
              No open leads.
            </EmptyNote>
          )}
        </div>
      </Card>
    </div>
  )
}
