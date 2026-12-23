import { FileUp, ReceiptText } from 'lucide-react'
import { useRef, useState, type DragEvent } from 'react'
import BillingDialog from '../components/BillingDialog'
import BulkImportDialog, { type ReadFile } from '../components/BulkImportDialog'
import ImportInvoiceDialog from '../components/ImportInvoiceDialog'
import RecordDialog, { type Field, type Values } from '../components/RecordDialog'
import { AddButton, Badge, Card, EditButton, EmptyNote, ErrorNote, SearchInput } from '../components/ui'
import type { Customer } from '../data/types'
import { useBilling } from '../lib/billing'
import { errorMessage } from '../lib/errors'
import { readInvoicePdf, type ParsedInvoice } from '../lib/invoicePdf'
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
  { name: 'mrr', label: 'Monthly fee', type: 'number', min: 0, half: true },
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
  const [billingFor, setBillingFor] = useState<string | null>(null)
  const billing = useBilling()
  const invoicesOf = (id: string) => billing.views.filter((i) => i.customerId === id)
  const billingCustomer = customers.find((c) => c.id === billingFor)

  // Importing an invoice PDF: read in the browser, checked in a dialog, then saved.
  const fileInput = useRef<HTMLInputElement>(null)
  const [imported, setImported] = useState<{ fileName: string; parsed: ParsedInvoice } | null>(null)
  const [bulk, setBulk] = useState<ReadFile[] | null>(null)
  const [reading, setReading] = useState('')
  const [importError, setImportError] = useState('')
  const [dragging, setDragging] = useState(false)
  const isPdf = (file: File) => /\.pdf$/i.test(file.name) || file.type === 'application/pdf'
  const openError = (file: File, err: unknown) =>
    /password/i.test(errorMessage(err)) ? 'Password-protected PDF' : `Couldn't open ${file.name}. It may be damaged or not a real PDF.`
  // One PDF opens the single-invoice check; several open the bulk table.
  const importFiles = async (list: FileList | File[] | null | undefined) => {
    const files = [...(list ?? [])]
    if (!files.length) return
    setImportError('')
    const pdfs = files.filter(isPdf)
    if (!pdfs.length) return setImportError(`${files.length === 1 ? `${files[0].name} isn't a PDF` : 'None of those are PDFs'}. Import invoice PDFs.`)
    if (pdfs.length > 50) return setImportError('Import at most 50 invoices at a time.')
    const tooBig = pdfs.find((f) => f.size > 10 * 1024 * 1024)
    if (pdfs.length === 1) {
      const file = pdfs[0]
      if (tooBig) return setImportError(`${file.name} is over 10 MB, which is too big for an invoice.`)
      setReading('Reading…')
      try {
        setImported({ fileName: file.name, parsed: await readInvoicePdf(file) })
      } catch (err) {
        setImportError(openError(file, err))
      } finally {
        setReading('')
      }
      return
    }
    const read: ReadFile[] = []
    for (const [i, file] of pdfs.entries()) {
      setReading(`Reading ${i + 1} of ${pdfs.length}…`)
      if (file.size > 10 * 1024 * 1024) {
        read.push({ fileName: file.name, failed: 'Over 10 MB, too big for an invoice' })
        continue
      }
      try {
        read.push({ fileName: file.name, parsed: await readInvoicePdf(file) })
      } catch (err) {
        read.push({ fileName: file.name, failed: /password/i.test(errorMessage(err)) ? 'Password-protected PDF' : 'Couldn’t open this PDF' })
      }
    }
    setReading('')
    const skippedFiles = files.length - pdfs.length
    if (skippedFiles) setImportError(`${skippedFiles} ${skippedFiles === 1 ? 'file wasn’t a PDF and was' : 'files weren’t PDFs and were'} left out.`)
    setBulk(read)
  }
  const canImport = !billing.notSetUp
  const onDrop = (e: DragEvent) => {
    if (!canImport || !e.dataTransfer.types.includes('Files')) return
    e.preventDefault()
    setDragging(false)
    void importFiles(e.dataTransfer.files)
  }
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
    <div
      className="relative space-y-4"
      onDragOver={(e) => {
        if (!canImport || !e.dataTransfer.types.includes('Files')) return
        e.preventDefault()
        setDragging(true)
      }}
      onDragLeave={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setDragging(false)
      }}
      onDrop={onDrop}
    >
      {dragging && (
        <div className="pointer-events-none absolute inset-0 z-10 flex items-center justify-center rounded-xl border-2 border-dashed border-blue-400 bg-blue-50/80 text-sm font-medium text-blue-700 dark:bg-blue-500/10 dark:text-blue-300">
          Drop invoice PDFs to import them
        </div>
      )}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <SearchInput label="Search customers" value={query} onChange={setQuery} />
        <div className="flex shrink-0 items-center justify-end gap-2">
          {canImport && (
            <>
              <button
                type="button"
                onClick={() => fileInput.current?.click()}
                disabled={!!reading}
                title="Import one or more invoice PDFs. You can also drop them on this page."
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-60 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
              >
                <FileUp size={15} />
                {reading || 'Import invoices'}
              </button>
              <input
                ref={fileInput}
                type="file"
                accept="application/pdf,.pdf"
                multiple
                className="hidden"
                onChange={(e) => {
                  void importFiles(e.target.files)
                  e.target.value = ''
                }}
              />
            </>
          )}
          <AddButton onClick={() => setEditing('new')}>Add customer</AddButton>
        </div>
      </div>
      <ErrorNote>{importError}</ErrorNote>
      <ErrorNote>{error ?? billing.error}</ErrorNote>
      {billing.notSetUp && (
        <p className="rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-800 dark:bg-amber-500/10 dark:text-amber-300">
          Invoices and payments aren't set up yet. An admin needs to run supabase/migrations/0011_billing.sql in the Supabase SQL Editor.
        </p>
      )}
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
                <p className="text-xs text-slate-400">Monthly fee</p>
                <p className="text-sm font-medium text-slate-700 dark:text-slate-300">{money(c.mrr, c.currency)}</p>
                {(c.currency ?? defaultCurrency) !== defaultCurrency && convert(c.mrr, c.currency) !== null && (
                  <p className="text-xs text-slate-400">≈ {formatMoney(Math.round(convert(c.mrr, c.currency) ?? 0), defaultCurrency)}</p>
                )}
              </div>
              <Badge>{c.health}</Badge>
            </div>
            {!billing.notSetUp && <BillingLine invoices={invoicesOf(c.id)} loading={billing.loading} onOpen={() => setBillingFor(c.id)} />}
            <p className="mt-3 text-xs text-slate-400">Customer since {formatDate(c.since)}</p>
          </Card>
        ))}
      </div>

      {imported && (
        <ImportInvoiceDialog
          fileName={imported.fileName}
          parsed={imported.parsed}
          customers={customers}
          invoices={billing.views}
          defaultCurrency={defaultCurrency}
          addCustomer={add}
          addInvoice={billing.invoices.add}
          addPayment={billing.payments.add}
          onDone={(customerId) => {
            setImported(null)
            setBillingFor(customerId)
          }}
          onClose={() => setImported(null)}
        />
      )}

      {bulk && (
        <BulkImportDialog
          files={bulk}
          customers={customers}
          invoices={billing.views}
          defaultCurrency={defaultCurrency}
          addCustomer={add}
          addInvoice={billing.invoices.add}
          addPayment={billing.payments.add}
          onClose={() => setBulk(null)}
        />
      )}

      {billingCustomer && (
        <BillingDialog
          customer={billingCustomer}
          invoices={invoicesOf(billingCustomer.id)}
          invoiceStore={billing.invoices}
          paymentStore={billing.payments}
          onClose={() => setBillingFor(null)}
        />
      )}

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

/** What the customer owes right now, with the way into their invoices. */
function BillingLine({ invoices, loading, onOpen }: { invoices: ReturnType<typeof useBilling>['views']; loading: boolean; onOpen: () => void }) {
  const open = invoices.filter((i) => i.balance > 0)
  const overdue = open.filter((i) => i.status === 'Overdue')
  const totals = new Map<Currency, number>()
  for (const i of open) totals.set(i.currency, (totals.get(i.currency) ?? 0) + i.balance)
  const owed = [...totals].map(([cur, amount]) => formatMoney(amount, cur)).join(' + ')
  const lastPaid = invoices.flatMap((i) => i.payments).sort((a, b) => b.paidOn.localeCompare(a.paidOn))[0]

  const summary = loading
    ? { text: 'Loading invoices…', tone: 'text-slate-400' }
    : invoices.length === 0
      ? { text: 'No invoices yet', tone: 'text-slate-400' }
      : overdue.length
        ? { text: `${owed} owed · ${overdue.length} overdue`, tone: 'text-rose-600 dark:text-rose-400' }
        : open.length
          ? { text: `${owed} owed`, tone: 'text-amber-700 dark:text-amber-300' }
          : { text: 'Paid up', tone: 'text-emerald-600 dark:text-emerald-400' }

  return (
    <div className="mt-3 flex items-center justify-between gap-3 rounded-lg bg-slate-50 px-3 py-2 dark:bg-slate-800/50">
      <div className="min-w-0">
        <p className={`truncate text-xs font-medium ${summary.tone}`}>{summary.text}</p>
        {lastPaid && <p className="truncate text-xs text-slate-400">Last paid {formatDate(lastPaid.paidOn)}</p>}
      </div>
      <button
        type="button"
        onClick={onOpen}
        className="inline-flex shrink-0 items-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs font-medium text-blue-600 hover:bg-blue-50 dark:text-blue-400 dark:hover:bg-blue-500/10"
      >
        <ReceiptText size={14} />
        Billing
      </button>
    </div>
  )
}
