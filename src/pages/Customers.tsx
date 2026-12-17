import { useState } from 'react'
import RecordDialog, { type Field, type Values } from '../components/RecordDialog'
import { AddButton, Badge, Card, EditButton, EmptyNote, ErrorNote, SearchInput } from '../components/ui'
import type { Customer } from '../data/types'
import { useCustomers } from '../lib/crmCollections'
import { currencies, formatDate, formatMoney, today, useConvert, useDefaultCurrency, useMoney, type Currency } from '../lib/format'
import { useMe } from '../lib/team'

const fields: Field[] = [
  { name: 'name', label: 'Contact name', required: true, half: true },
  { name: 'company', label: 'Company', half: true },
  { name: 'email', label: 'Email', type: 'email', half: true },
  { name: 'phone', label: 'Phone', type: 'tel', half: true },
  { name: 'plan', label: 'Plan', type: 'select', half: true, options: ['Starter', 'Growth', 'Enterprise'] },
  { name: 'health', label: 'Account health', type: 'select', half: true, options: ['Good', 'At Risk', 'Churned'] },
  { name: 'mrr', label: 'Monthly revenue', type: 'number', min: 0, half: true },
  { name: 'currency', label: 'Currency', type: 'select', half: true, options: currencies },
  { name: 'since', label: 'Customer since', type: 'date', required: true, half: true },
]

const colors = ['#2563eb', '#0284c7', '#059669', '#b45309', '#be185d', '#7c3aed']

const initials = (name: string) =>
  name
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0])
    .join('')
    .toUpperCase()

export default function Customers() {
  const { data: customers, loading, error, add, update, remove } = useCustomers()
  const money = useMoney()
  const defaultCurrency = useDefaultCurrency()
  const { convert } = useConvert()
  const { isAdmin } = useMe()
  const [query, setQuery] = useState('')
  const [editing, setEditing] = useState<Customer | 'new' | null>(null)
  const current = editing === 'new' ? null : editing

  const q = query.trim().toLowerCase()
  const visible = customers.filter((c) => `${c.name} ${c.company} ${c.email}`.toLowerCase().includes(q))

  const save = (v: Values) => {
    const data = {
      name: v.name,
      company: v.company,
      email: v.email,
      phone: v.phone,
      plan: v.plan as Customer['plan'],
      mrr: Number(v.mrr) || 0,
      currency: v.currency as Currency,
      health: v.health as Customer['health'],
      since: v.since,
    }
    return current
      ? update(current.id, data)
      : add({ ...data, avatarColor: colors[Math.floor(Math.random() * colors.length)] })
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-3">
        <SearchInput label="Search customers" value={query} onChange={setQuery} />
        <AddButton onClick={() => setEditing('new')}>Add customer</AddButton>
      </div>
      <ErrorNote>{error}</ErrorNote>
      {visible.length === 0 && (
        <EmptyNote loading={loading} error={error}>
          {q ? 'No customers match your search.' : 'No customers yet. Add one, or convert a lead from the Leads page.'}
        </EmptyNote>
      )}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {visible.map((c) => (
          <Card key={c.id}>
            <div className="flex items-center gap-3">
              <div
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-sm font-semibold text-white"
                style={{ backgroundColor: c.avatarColor }}
              >
                {initials(c.name)}
              </div>
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-semibold text-slate-800 dark:text-slate-200">{c.name}</p>
                <p className="truncate text-xs text-slate-500 dark:text-slate-400">{c.company}</p>
              </div>
              <EditButton label={c.name} onClick={() => setEditing(c)} />
            </div>
            <div className="mt-4 space-y-1.5 text-xs text-slate-500 dark:text-slate-400">
              <p className="truncate">
                {c.email ? (
                  <a href={`mailto:${c.email}`} className="hover:underline">
                    {c.email}
                  </a>
                ) : (
                  'No email'
                )}
              </p>
              <p>
                {c.phone ? (
                  <a href={`tel:${c.phone}`} className="hover:underline">
                    {c.phone}
                  </a>
                ) : (
                  'No phone'
                )}
              </p>
            </div>
            <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3 dark:border-slate-800">
              <div>
                <p className="text-xs text-slate-400">Plan</p>
                <p className="text-sm font-medium text-slate-700 dark:text-slate-300">{c.plan}</p>
              </div>
              <div>
                <p className="text-xs text-slate-400">Monthly</p>
                <p className="text-sm font-medium text-slate-700 dark:text-slate-300">{money(c.mrr, c.currency)}</p>
                {(c.currency ?? defaultCurrency) !== defaultCurrency && convert(c.mrr, c.currency) !== null && (
                  <p className="text-xs text-slate-400">≈ {formatMoney(Math.round(convert(c.mrr, c.currency) ?? 0), defaultCurrency)}</p>
                )}
              </div>
              <Badge>{c.health}</Badge>
            </div>
            <p className="mt-3 text-xs text-slate-400">Customer since {formatDate(c.since)}</p>
          </Card>
        ))}
      </div>

      {editing && (
        <RecordDialog
          title={current ? 'Edit customer' : 'Add customer'}
          fields={fields}
          initial={{
            name: current?.name ?? '',
            company: current?.company ?? '',
            email: current?.email ?? '',
            phone: current?.phone ?? '',
            plan: current?.plan ?? 'Starter',
            mrr: String(current?.mrr ?? 0),
            currency: current?.currency ?? defaultCurrency,
            health: current?.health ?? 'Good',
            since: current?.since ?? today(),
          }}
          onSave={save}
          onDelete={current && isAdmin ? () => remove(current.id) : undefined}
          onClose={() => setEditing(null)}
        />
      )}
    </div>
  )
}
