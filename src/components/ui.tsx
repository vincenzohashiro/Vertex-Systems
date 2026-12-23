import { Pencil, Plus, type LucideIcon } from 'lucide-react'
import type { ReactNode } from 'react'

export function Card({ children, className = '' }: { children: ReactNode; className?: string }) {
  return (
    <div
      className={`rounded-xl border border-slate-200 bg-white p-4 shadow-sm transition-colors duration-200 sm:p-5 dark:border-slate-800 dark:bg-slate-900 ${className}`}
    >
      {children}
    </div>
  )
}

export type Accent = 'blue' | 'emerald' | 'amber' | 'rose'

export const accentClasses: Record<Accent, string> = {
  blue: 'bg-brand-50 text-brand-600 dark:bg-brand-500/10 dark:text-brand-300',
  emerald: 'bg-emerald-50 text-emerald-600 dark:bg-emerald-500/10 dark:text-emerald-300',
  amber: 'bg-amber-50 text-amber-600 dark:bg-amber-500/10 dark:text-amber-300',
  rose: 'bg-rose-50 text-rose-600 dark:bg-rose-500/10 dark:text-rose-300',
}

export function StatCard({
  label,
  value,
  icon: Icon,
  accent = 'blue',
  trend,
}: {
  label: string
  value: string
  icon: LucideIcon
  accent?: Accent
  trend?: string
}) {
  return (
    <Card className="min-w-0">
      <div className="flex items-start justify-between gap-2">
        <p className="text-xs font-medium leading-tight text-slate-500 sm:text-sm dark:text-slate-400">{label}</p>
        <div className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg sm:h-10 sm:w-10 ${accentClasses[accent]}`}>
          <Icon size={18} />
        </div>
      </div>
      <p className="mt-1 break-words text-xl font-semibold tabular-nums text-slate-900 sm:mt-2 sm:text-2xl dark:text-slate-100">{value}</p>
      {trend && <p className="mt-1 text-xs leading-snug text-slate-400">{trend}</p>}
    </Card>
  )
}

const badgeColors: Record<string, string> = {
  // lead statuses
  New: 'bg-sky-50 text-sky-700 dark:bg-sky-500/10 dark:text-sky-300',
  Contacted: 'bg-amber-50 text-amber-700 dark:bg-amber-500/10 dark:text-amber-300',
  Qualified: 'bg-blue-50 text-blue-700 dark:bg-blue-500/10 dark:text-blue-300',
  Proposal: 'bg-purple-50 text-purple-700 dark:bg-purple-500/10 dark:text-purple-300',
  Won: 'bg-emerald-50 text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-300',
  Lost: 'bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400',
  // customer health
  Good: 'bg-emerald-50 text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-300',
  'At Risk': 'bg-amber-50 text-amber-700 dark:bg-amber-500/10 dark:text-amber-300',
  Churned: 'bg-rose-50 text-rose-700 dark:bg-rose-500/10 dark:text-rose-300',
  // system demo status
  Live: 'bg-emerald-50 text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-300',
  Preview: 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300',
  // booking status
  Confirmed: 'bg-emerald-50 text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-300',
  Pending: 'bg-amber-50 text-amber-700 dark:bg-amber-500/10 dark:text-amber-300',
  // two-step verification (Team page)
  'Two-step on': 'bg-emerald-50 text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-300',
  'Two-step off': 'bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400',
  // invoice status (Customers page)
  Paid: 'bg-emerald-50 text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-300',
  'Part paid': 'bg-amber-50 text-amber-700 dark:bg-amber-500/10 dark:text-amber-300',
  Overdue: 'bg-rose-50 text-rose-700 dark:bg-rose-500/10 dark:text-rose-300',
  Unpaid: 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300',
  // task priority
  High: 'bg-rose-50 text-rose-700 dark:bg-rose-500/10 dark:text-rose-300',
  Medium: 'bg-amber-50 text-amber-700 dark:bg-amber-500/10 dark:text-amber-300',
  Low: 'bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400',
}

export function Badge({ children }: { children: string }) {
  const color = badgeColors[children] ?? 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300'
  return (
    <span className={`inline-flex items-center whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-medium ${color}`}>
      {children}
    </span>
  )
}

export function ErrorNote({ children }: { children: ReactNode }) {
  if (!children) return null
  return (
    <p role="alert" className="rounded-lg bg-rose-50 px-3 py-2 text-sm text-rose-700 dark:bg-rose-500/10 dark:text-rose-300">
      {children}
    </p>
  )
}

/** Shown in place of a list that is loading or empty. Shows nothing when there's an error instead. */
export function EmptyNote({ loading, error, children }: { loading: boolean; error: string | null; children: ReactNode }) {
  if (error) return null
  return <p className="py-6 text-center text-sm text-slate-400">{loading ? 'Loading...' : children}</p>
}

export function SearchInput({ label, value, onChange }: { label: string; value: string; onChange: (value: string) => void }) {
  return (
    <input
      type="search"
      value={value}
      onChange={(e) => onChange(e.target.value)}
      placeholder={`${label}...`}
      aria-label={label}
      className="w-full min-w-0 max-w-sm rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 placeholder:text-slate-400 focus:border-blue-400 focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
    />
  )
}

export function AddButton({ onClick, children }: { onClick: () => void; children: ReactNode }) {
  return (
    <button
      onClick={onClick}
      className="inline-flex shrink-0 items-center gap-1.5 rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-500"
    >
      <Plus size={15} />
      {children}
    </button>
  )
}

export function EditButton({ label, onClick }: { label: string; onClick: () => void }) {
  return (
    <button
      onClick={onClick}
      aria-label={`Edit ${label}`}
      title="Edit"
      className="shrink-0 rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200"
    >
      <Pencil size={14} />
    </button>
  )
}
